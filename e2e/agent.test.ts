// The LLM scanners and the harvest agent against real Claude Code: no mocks.
// Needs the `claude` CLI logged in, and network for the harvest. Costs tokens.
// Model output varies, so each test retries with a fresh run id.
import { afterAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createWorkspace, evalReport } from "./workspace";

const ws = createWorkspace();
afterAll(() => ws.dispose());

const LLM = { timeout: 900_000, retry: 2 };
const runId = (name: string) => `${name}-${Date.now()}`;

describe("agent scanners", () => {
  test("reentrancy step suite: the agent passes 3/3 where the baseline passed 2/3", () => {
    const r = ws.run(
      "bin/smithers eval audit/workflows/scan-reentrancy.tsx --cases audit/evals/reentrancy.agent.jsonl --suite reentrancy-agent --force -j 3",
      { timeoutMs: 600_000 },
    );
    const report = evalReport(ws, "reentrancy-agent");
    expect(report.summary, r.out).toMatchObject({ total: 3, passed: 3, inconclusive: 0 });
    expect(r.code).toBe(0);
  }, LLM);

  test("the full pipeline in agent mode finds tx.origin without the reentrancy false positive", () => {
    const id = runId("e2e-agent");
    const r = ws.run(
      `bin/smithers up audit/workflows/audit.tsx --run-id ${id} --input '{"file":"DeFiVulnLabs/src/test/txorigin.sol","mode":"agent"}'`,
      { timeoutMs: 600_000 },
    );
    expect(r.code, r.out).toBe(0);
    const [report] = ws.rows("report", id);
    expect(report.kinds).toContain("tx-origin");
    expect(report.kinds).not.toContain("reentrancy");
    const txLine = report.findings.find((f: any) => f.kind === "tx-origin").line;
    const src = readFileSync(join(ws.dir, report.file), "utf8").split("\n");
    expect(src[txLine - 1]).toContain("tx.origin");
  }, LLM);
});

describe("harvest", () => {
  test("turns Optimism audit findings into runnable eval cases", () => {
    const id = runId("e2e-harvest");
    const r = ws.run(`bin/smithers up audit/harvest/optimism.tsx --allow-network --run-id ${id}`, { timeoutMs: 900_000 });
    expect(r.code, r.out).toBe(0);
    const [written] = ws.rows("written", id);
    expect(written.count, JSON.stringify(written)).toBeGreaterThan(0);

    const cases = readFileSync(join(ws.dir, written.path), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(cases).toHaveLength(written.count);
    for (const c of cases) {
      expect(readFileSync(join(ws.dir, c.input.file), "utf8")).toContain("pragma solidity");
      expect(c.metadata.url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/ethereum-optimism\/optimism\/[0-9a-f]{40}\//);
    }
    // The harvested contracts feed the fine-tuning dataset.
    const d = ws.run("bun audit/fireworks/to-dataset.ts");
    expect(d.out.trim().split("\n")).toHaveLength(3 + written.count);
  }, LLM);
});
