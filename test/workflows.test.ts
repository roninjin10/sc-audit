// Workflow-level tests with the Smithers testing kit (smthrs/testing).
// These check graph structure, schemas, and prompts in memory. Real runs
// through the CLI live in e2e/.
import { describe, expect, test } from "bun:test";
import { coverWorkflow, fakeAgent, simMatchers, simulate } from "smthrs/testing";
import { auditInput, scanResult, type ScanResult } from "../audit/lib/schema";
import audit from "../audit/workflows/audit.tsx";
import scanReentrancy from "../audit/workflows/scan-reentrancy.tsx";
import harvest from "../audit/harvest/optimism.tsx";
import deck from "../deck/deck.tsx";

// smthrs 0.35 types each matcher's `received` as a Sim, which bun's
// expect.extend signature (received: unknown) rejects under strict mode.
expect.extend(simMatchers as never);

// simulate() and coverWorkflow() in smthrs 0.35 pass input through without
// applying the input schema's defaults; `smithers up` applies them. Parse first
// so tests see the same input a real run does.
const input = (file: string, mode?: "agent") => auditInput.parse({ file, mode });

const SCANS = ["scan-reentrancy", "scan-tx-origin", "scan-overflow"];

describe("audit workflow", () => {
  test("baseline: every scanner, then the report, with the talk's verdicts", async () => {
    const result = await coverWorkflow(audit, {
      inputs: [
        input("DeFiVulnLabs/src/test/Reentrancy.sol"),
        input("DeFiVulnLabs/src/test/txorigin.sol"),
        input("DeFiVulnLabs/src/test/Overflow.sol"),
      ],
      executeCompute: true,
    });
    expect(result.coveredNodes.sort()).toEqual([...SCANS, "report"].sort());
    expect(result.outputs.report.map((r: any) => r.verdict)).toEqual([
      "reentrancy",
      "reentrancy,tx-origin", // baseline false positive; pipeline.jsonl expects "tx-origin"
      "overflow,reentrancy", // same false positive; expected "overflow"
    ]);
  });

  test("baseline never calls an agent", async () => {
    // Unmocked agent tasks fail a simulation, so finishing proves none ran.
    const sim = simulate(audit, { input: input("DeFiVulnLabs/src/test/Reentrancy.sol") });
    await sim.run();
    expect(sim).toHaveFinished();
    expect(sim).toHaveExecutedInOrder(["scan-reentrancy", "report"]);
  });

  test("agent mode: one prompt per scanner, report merges agent findings", async () => {
    const answers: Record<string, ScanResult> = {
      "scan-reentrancy": { kind: "reentrancy", found: false, findings: [] },
      "scan-tx-origin": {
        kind: "tx-origin", found: true,
        findings: [{ kind: "tx-origin", severity: "high", line: 67, title: "tx.origin auth", why: "phishing" }],
      },
      "scan-overflow": { kind: "overflow", found: false, findings: [] },
    };
    const mocks = Object.fromEntries(SCANS.map((id) => [id, fakeAgent(scanResult, answers[id])]));
    const sim = simulate(audit, { input: input("DeFiVulnLabs/src/test/txorigin.sol", "agent"), mocks });
    await sim.run();

    expect(sim).toHaveFinished();
    expect(sim.outputs.report).toMatchObject([{ verdict: "tx-origin", findingCount: 1 }]);
    for (const id of SCANS) {
      const prompt = String(sim.task(id).prompts[0]);
      expect(prompt).toContain(`Only report kind "${id.replace("scan-", "")}"`);
      expect(prompt).toContain(`67:         require(tx.origin == owner, "Not owner");`);
    }
  });

  test("agent output that breaks the schema fails the run", async () => {
    const bad = { "scan-*": { kind: "reentrancy", found: "yes" } };
    const sim = simulate(audit, { input: input("DeFiVulnLabs/src/test/txorigin.sol", "agent"), mocks: bad });
    await expect(sim.run()).rejects.toThrow("output failed validation");
    expect(sim.status).toBe("failed");
  });
});

describe("scan-reentrancy workflow", () => {
  test("baseline covers its one task", async () => {
    const result = await coverWorkflow(scanReentrancy, {
      input: input("DeFiVulnLabs/src/test/ERC777-reentrancy.sol"),
      executeCompute: true,
    });
    expect(result.outputs.scan).toMatchObject([{ kind: "reentrancy", found: true }]);
  });

  test("agent mode sends the reentrancy prompt", async () => {
    const agent = fakeAgent(scanResult, { kind: "reentrancy", found: true, findings: [] });
    const sim = simulate(scanReentrancy, {
      input: input("DeFiVulnLabs/src/test/Reentrancy.sol", "agent"),
      mocks: { scan: agent },
    });
    await sim.run();
    expect(agent.calls).toHaveLength(1);
    expect(String(agent.lastPrompt())).toContain("Find reentrancy");
  });
});

describe("harvest workflow", () => {
  test("the harvest agent runs before the write task", async () => {
    // Compute is stubbed here. write-cases has unit tests, and e2e/agent.test.ts
    // runs the real handoff.
    const result = await coverWorkflow(harvest, { input: {} });
    expect(result.executed).toEqual(["harvest", "write"]);
  });
});

describe("deck workflow", () => {
  test("one slideshow task", async () => {
    const result = await coverWorkflow(deck, { input: { startAt: 0, rehearse: true } });
    expect(result.executed).toEqual(["slideshow"]);
  });
});
