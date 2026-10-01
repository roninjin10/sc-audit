// The flows on the in-memory engine: real actions, no CLI. Agent steps run
// against a scripted model behind the seat resolver. Real CLI runs are in e2e/.
import * as Agent from "@smthrs/agent/Agent";
import * as AgentAction from "@smthrs/agent/AgentAction";
import * as Budget from "@smthrs/agent/Budget";
import * as QuotaPolicy from "@smthrs/agent/QuotaPolicy";
import * as ScriptedJudge from "@smthrs/agent/ScriptedJudge";
import * as Seat from "@smthrs/agent/Seat";
import * as SeatResolver from "@smthrs/agent/SeatResolver";
import * as Model from "@smthrs/model/Model";
import * as ModelEvent from "@smthrs/model/ModelEvent";
import * as Registry from "@smthrs/registry/Registry";
import * as Plan from "@smthrs/testing/Plan";
import { describe, expect, test } from "bun:test";
import { Effect, Layer, Option, Stream } from "effect";
import { executeInProcess } from "../audit/lib/execute.ts";
import type { ScanResult } from "../audit/lib/schema.ts";
import * as audit from "../flows/audit/flow.ts";
import * as deck from "../flows/deck/flow.ts";
import * as harvest from "../flows/harvest-optimism/flow.ts";
import * as scanReentrancy from "../flows/scan-reentrancy/flow.ts";

const planned = async (flow: any, payload: unknown) =>
  (await Effect.runPromise(Plan.planOf(flow, payload) as Effect.Effect<Plan.Plan, unknown, never>)).nodes;
const calls = (nodes: ReadonlyArray<Plan.Node>) => nodes.filter((n) => n.kind === "ActionCall").map((n) => n.id);

// A model that answers each agent step with one cell. `answer` sees the prompt.
const scripted = (answer: (prompt: string) => ScanResult, prompts: string[]): Model.Model =>
  Model.make({
    stream: (request) =>
      Stream.suspend(() => {
        // The loop keeps the task in the system prefix and the frame in the messages.
        const prompt = [
          ...request.system.map((p) => p.text),
          ...request.messages.flatMap((m) => m.content.flatMap((p) => (p.type === "text" ? [p.text] : []))),
        ].join("\n");
        prompts.push(prompt);
        const cell = "```cell\nctx.done(" + JSON.stringify(answer(prompt)) + ")\n```";
        return Stream.fromIterable([
          ModelEvent.ModelEvent.TextStart({ type: "text-start", id: "cell" }),
          ModelEvent.ModelEvent.TextDelta({ type: "text-delta", id: "cell", text: cell }),
          ModelEvent.ModelEvent.TextEnd({ type: "text-end", id: "cell" }),
          ModelEvent.ModelEvent.Settle({ type: "settle", stopReason: "stop" }),
        ]);
      }),
  });

const prepared = {
  routeId: "scripted", protocolId: "scripted", method: "POST" as const, url: "https://scripted.invalid/",
  publicHeaders: {}, body: new TextEncoder().encode("{}"), bodyText: "{}",
};

// The agent host the CLI would supply, with every seat resolved to `model`.
const agentHost = (model: Model.Model) =>
  Layer.mergeAll(
    AgentAction.layerHost({
      registry: Registry.makeNoop({ list: () => Effect.succeed([]), visible: () => Effect.succeed([]), getOption: () => Effect.succeed(Option.none()) }),
      limits: { calls: 8 },
      capabilityEnvelope: [],
      maxFrames: 4,
    }),
    SeatResolver.layer({
      resolve: (id) =>
        Effect.succeed(Seat.make({
          id, modelId: Seat.modelIdOf(id), model, contextWindowTokens: 200_000,
          // The loop seals each request's prepared form into the step key; nothing is sent.
          route: { prepare: () => Effect.succeed(prepared) },
        })),
    }),
    Agent.layer,
  ).pipe(
    Layer.provideMerge(Layer.mergeAll(QuotaPolicy.layerDefault(), Budget.layerUnbounded())),
    Layer.provideMerge(Agent.layerDefaults),
    Layer.provideMerge(ScriptedJudge.layer),
  );

describe("audit flow", () => {
  // No agent host is provided, so an agent step could not run: these verdicts
  // come from the regex scanners alone.
  test("baseline: the talk's verdicts, regex scanners only", async () => {
    const verdicts = [];
    for (const file of ["Reentrancy.sol", "txorigin.sol", "Overflow.sol"]) {
      verdicts.push((await executeInProcess(audit, { file: `DeFiVulnLabs/src/test/${file}` })).verdict);
    }
    expect(verdicts).toEqual([
      "reentrancy",
      "reentrancy,tx-origin", // baseline false positive; evals/pipeline.jsonl expects "tx-origin"
      "overflow,reentrancy", // same false positive; expected "overflow"
    ]);
  });

  test("the plan carries both modes: an agent step and a regex scan per scanner, one read, one report", async () => {
    const plan = calls(await planned(audit.default, { file: "x.sol" }));
    expect(plan).toHaveLength(8);
    for (const kind of ["reentrancy", "tx-origin", "overflow"]) {
      expect(plan.filter((id) => id.endsWith(`.all.${kind}`))).toHaveLength(2);
    }
    expect(calls(await planned(audit.default, { file: "x.sol", mode: "agent" }))).toEqual(plan);
  });

  test("agent mode: each scanner's prompt names its kind and carries the numbered contract", async () => {
    const prompts: string[] = [];
    const model = scripted((prompt) => {
      const kind = /Only report kind "([a-z-]+)"/.exec(prompt)![1];
      return kind === "tx-origin"
        ? { kind, found: true, findings: [{ kind, severity: "high", line: 67, title: "tx.origin auth", why: "phishing" }] }
        : { kind, found: false, findings: [] };
    }, prompts);
    const report = await executeInProcess(audit, { file: "DeFiVulnLabs/src/test/txorigin.sol", mode: "agent" }, agentHost(model));

    expect(report).toMatchObject({ verdict: "tx-origin", findingCount: 1 });
    expect(prompts).toHaveLength(3);
    for (const kind of ["reentrancy", "tx-origin", "overflow"]) {
      const prompt = prompts.find((p) => p.includes(`Only report kind "${kind}"`));
      expect(prompt).toContain(`67:         require(tx.origin == owner, "Not owner");`);
    }
  });

  test("an answer that breaks the schema fails the run", async () => {
    const model = scripted(() => ({ kind: "reentrancy", found: "yes" }) as never, []);
    const failure = await executeInProcess(audit, { file: "DeFiVulnLabs/src/test/txorigin.sol", mode: "agent" }, agentHost(model)).catch((e) => e);
    // One correction is spent re-asking, then the step fails naming the bad field.
    expect(failure).toMatchObject({ code: "correction_exhausted", issues: [{ path: "found", message: "Expected boolean" }] });
  });

  test("a missing contract fails with the path", async () => {
    await expect(executeInProcess(audit, { file: "contracts/missing.sol" })).rejects.toThrow("Contract not found: contracts/missing.sol");
  });

  test("an unknown mode is refused by the payload schema", async () => {
    await expect(planned(audit.default, { file: "x.sol", mode: "magic" })).rejects.toThrow(`Expected "baseline" | "agent"`);
  });

  test("an agent finding must cite a whole line", async () => {
    const model = scripted((prompt) => {
      const kind = /Only report kind "([a-z-]+)"/.exec(prompt)![1];
      return { kind, found: true, findings: [{ kind, severity: "high", line: 2.5, title: "t", why: "w" }] };
    }, []);
    const failure = await executeInProcess(audit, { file: "DeFiVulnLabs/src/test/txorigin.sol", mode: "agent" }, agentHost(model)).catch((e) => e);
    expect(failure).toMatchObject({ code: "correction_exhausted", issues: [{ path: "findings[0].line", message: "Expected an integer" }] });
  });
});

test("scan-reentrancy runs one scanner", async () => {
  const scan = await executeInProcess(scanReentrancy, { file: "DeFiVulnLabs/src/test/ERC777-reentrancy.sol" });
  expect(scan).toMatchObject({ kind: "reentrancy", found: true });
  expect(calls(await planned(scanReentrancy.default, { file: "x.sol" }))).toHaveLength(3); // read + agent, or scan
});

test("harvest asks for 1 to 10 reports", async () => {
  for (const reports of [0, 11, 1.5]) await expect(planned(harvest.default, { reports })).rejects.toThrow();
});

test("harvest fans out one agent step per report, then writes", async () => {
  const nodes = calls(await planned(harvest.default, { reports: 3 }));
  expect(nodes).toHaveLength(5); // Reports, 3 × Harvest, Write
  expect(nodes.filter((id) => /\.report\d$/.test(id))).toHaveLength(3);
});

test("the deck is one slideshow step", async () => {
  expect(calls(await planned(deck.default, { startAt: 0, rehearse: true }))).toEqual(["root.flow"]);
});
