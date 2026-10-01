// The pieces every suite shares: JSONL cases, an executor that runs each case
// through the real flow, and one scorer that checks the expected fields.
//   bin/smithers eval run pipeline
import { Flow } from "@smthrs/core";
import { CaseExecutor, EvalError } from "@smthrs/evals";
import * as Binding from "@smthrs/scorers/Binding";
import * as Scorer from "@smthrs/scorers/Scorer";
import { Effect } from "effect";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { executeInProcess } from "../audit/lib/execute.ts";
import { runFlow } from "../audit/lib/run-flow.ts";
import { ROOT } from "../audit/lib/source.ts";

export type Case = { name: string; input: Record<string, unknown>; expected: Record<string, unknown> };

export const readCases = (file: string): Case[] =>
  readFileSync(resolve(ROOT, file), "utf8").split("\n").filter(Boolean).map((l) => {
    const { name, input, expected } = JSON.parse(l);
    return { name, input, expected };
  });

// Each expected key must match the output exactly, so a false positive fails as
// loudly as a miss: { verdict } for the pipeline, { found } for one scanner.
const exact = Scorer.make({
  id: "sc-audit/exact",
  version: "1",
  name: "exact",
  score: ({ output, groundTruth }) => {
    const want = groundTruth as Record<string, unknown>;
    const got = Object.fromEntries(Object.keys(want).map((k) => [k, (output as Record<string, unknown>)[k]]));
    const pass = Object.keys(want).every((k) => got[k] === want[k]);
    return Effect.succeed({ score: pass ? 1 : 0, reason: `want ${JSON.stringify(want)} got ${JSON.stringify(got)}`, meta: { want, got } });
  },
});

// Baseline cases run the flow in this process, in milliseconds. Agent cases need
// the CLI's Claude Code seat: each is a durable run.
async function execute(flow: string, input: Record<string, unknown>) {
  if (input.mode !== "agent") return executeInProcess(await import(resolve(ROOT, "flows", flow, "flow.ts")), input);
  const run = await runFlow(flow, input);
  if (run.status !== "completed") throw new Error(`${run.runId} ${run.status}: ${run.cause}`);
  return run.output;
}

export function suiteOf(options: { name: string; flow: string; cases: Case[]; concurrency?: number }) {
  const target = Flow.make({ name: options.flow });
  return {
    suite: {
      name: options.name,
      cases: options.cases,
      bindings: [Binding.make({ scorer: exact, appliesTo: target })],
      concurrency: options.concurrency ?? 1,
    },
    executor: CaseExecutor.make((c) =>
      Effect.tryPromise({
        try: async () => {
          const started = Date.now();
          return { output: await execute(options.flow, c.input as Case["input"]), stepKey: `${options.name}/${c.name}`, latencyMs: Date.now() - started, target };
        },
        catch: (e) => new EvalError.EvalError({ code: "executor", message: (e as Error).message }),
      })
    ),
  };
}
