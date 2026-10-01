// The LLM scanners and the harvest agent against real Claude Code: no mocks.
// Needs the `claude` CLI logged in, and network for the harvest. Costs tokens.
// Model output varies, so each test retries; every attempt is a new run.
import { afterAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createWorkspace, scores } from "./workspace";

const ws = createWorkspace();
afterAll(() => ws.dispose());

const LLM = { timeout: 900_000, retry: 2 };

describe("agent scanners", () => {
  test("reentrancy step suite: the agent passes 3/3 where the baseline passed 2/3", () => {
    const runId = `e2e-agent-${Date.now()}`;
    const r = ws.run(`bin/smithers eval run reentrancy-agent --run-id ${runId} --silent`, { timeoutMs: 900_000 });
    expect(r.code, r.out).toBe(0);
    expect(scores(ws.evalRun(runId))).toEqual({ "positive-classic": 1, "positive-erc777": 1, "negative-tx-origin": 1 });
  }, LLM);

  test("the full pipeline in agent mode finds tx.origin without the reentrancy false positive", () => {
    const r = ws.flow("audit", { file: "DeFiVulnLabs/src/test/txorigin.sol", mode: "agent" });
    expect(r.status, r.out).toBe("completed");
    expect(r.output.kinds).toContain("tx-origin");
    expect(r.output.kinds).not.toContain("reentrancy");
    const line = r.output.findings.find((f: any) => f.kind === "tx-origin").line;
    expect(readFileSync(join(ws.dir, r.output.file), "utf8").split("\n")[line - 1]).toContain("tx.origin");
  }, LLM);
});

describe("harvest", () => {
  test("turns Optimism audit findings into runnable eval cases", () => {
    const r = ws.flow("harvest-optimism", { reports: 3 }, { timeoutMs: 900_000 });
    expect(r.status, r.out).toBe("completed");
    // The newest reports may hold no finding that names a file and commit, so
    // zero is a valid result; whatever was written must be runnable.

    const cases = readFileSync(join(ws.dir, r.output.path), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    expect(cases).toHaveLength(r.output.count);
    for (const c of cases) {
      expect(readFileSync(join(ws.dir, c.input.file), "utf8")).toContain("pragma solidity");
      expect(c.metadata.url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/ethereum-optimism\/optimism\/[0-9a-f]{40}\//);
    }
    // The harvested contracts feed the fine-tuning dataset.
    expect(ws.run("bun audit/fireworks/to-dataset.ts 2>/dev/null").out.trim().split("\n")).toHaveLength(3 + r.output.count);
  }, LLM);
});
