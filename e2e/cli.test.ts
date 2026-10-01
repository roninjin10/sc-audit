// The audit pipeline through the real Smithers CLI, regex baseline only:
// no LLM, no network, no mocks. Runs in CI.
import { afterAll, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createWorkspace, evalReport } from "./workspace";

const ws = createWorkspace();
afterAll(() => ws.dispose());

const up = (runId: string, input: object, extra = "") =>
  ws.run(`bin/smithers up audit/workflows/audit.tsx --run-id ${runId} --input '${JSON.stringify(input)}' ${extra}`);

describe("smithers up", () => {
  test("audits a contract and persists the report row", () => {
    const r = up("e2e-reentrancy", { file: "DeFiVulnLabs/src/test/Reentrancy.sol" });
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain("status: finished");

    const [report] = ws.rows("report", "e2e-reentrancy");
    expect(report).toMatchObject({ file: "DeFiVulnLabs/src/test/Reentrancy.sol", verdict: "reentrancy", finding_count: 1 });
    const src = readFileSync(join(ws.dir, report.file), "utf8").split("\n");
    expect(src[report.findings[0].line - 1]).toContain(".call{value:");
    expect(ws.rows("scan", "e2e-reentrancy").map((s) => s.kind).sort()).toEqual(["overflow", "reentrancy", "tx-origin"]);
  });

  test("a missing contract fails the run with a readable error", () => {
    const r = up("e2e-missing", { file: "contracts/nope.sol" });
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("Contract not found: contracts/nope.sol");
  });

  test("a failed run resumes in place once the cause is fixed", () => {
    const file = "contracts/late.sol";
    expect(up("e2e-resume", { file }).code).not.toBe(0);
    mkdirSync(join(ws.dir, "contracts"), { recursive: true });
    cpSync(join(ws.dir, "DeFiVulnLabs/src/test/txorigin.sol"), join(ws.dir, file));

    const r = ws.run(`bin/smithers up audit/workflows/audit.tsx --run-id e2e-resume --resume true`);
    expect(r.code, r.out).toBe(0);
    expect(ws.rows("report", "e2e-resume")).toMatchObject([{ file, verdict: "reentrancy,tx-origin" }]);
  });
});

describe("smithers eval", () => {
  // The talk's story: the regex baseline over-reports reentrancy.
  test("pipeline suite: baseline passes 1/3, failing on the reentrancy false positive", () => {
    const r = ws.run("bin/smithers eval audit/workflows/audit.tsx --cases audit/evals/pipeline.jsonl --suite pipeline --force");
    expect(r.code, r.out).toBe(1); // 1 = cases failed; anything else is a broken eval
    const report = evalReport(ws, "pipeline");
    expect(report.summary).toMatchObject({ total: 3, passed: 1, inconclusive: 0 });
    expect(Object.fromEntries(report.results.map((c: any) => [c.caseId, c.output.report[0].verdict]))).toEqual({
      "reentrancy-classic": "reentrancy",
      "tx-origin-wallet": "reentrancy,tx-origin",
      "overflow-timelock": "overflow,reentrancy",
    });
  });

  test("reentrancy step suite: baseline passes 2/3, failing the negative case", () => {
    const r = ws.run("bin/smithers eval audit/workflows/scan-reentrancy.tsx --cases audit/evals/reentrancy.jsonl --suite reentrancy --force");
    expect(r.code, r.out).toBe(1);
    const report = evalReport(ws, "reentrancy");
    expect(report.results.map((c: any) => [c.caseId, c.passed])).toEqual([
      ["positive-classic", true],
      ["positive-erc777", true],
      ["negative-tx-origin", false],
    ]);

    const board = ws.run("bun audit/evals/scoreboard.ts reentrancy");
    expect(board.code, board.out).toBe(0);
    expect(board.out).toContain("suite reentrancy   2/3 passed");
    expect(board.out).toMatch(/FAIL\x1b\[0m {2}negative-tx-origin +want false +got true/);
    expect(ws.run("bun audit/evals/scoreboard.ts reentrancy --expect 2").code).toBe(0);
    const wrong = ws.run("bun audit/evals/scoreboard.ts reentrancy --expect 3");
    expect(wrong.code).toBe(1);
    expect(wrong.out).toContain("Expected 3/3 to pass, got 2.");
  });

  // The deck once printed the previous run's scoreboard when an eval crashed.
  test("the deck's eval demo shows the crash, not a stale report", () => {
    const r = ws.run(`mkdir -p .smithers/evals && ` +
      `echo '{"summary":{"total":1,"passed":1},"durationMs":1,"results":[]}' > .smithers/evals/stale.json && ` +
      `bun -e 'import { evalSuite, shellLog } from "./deck/lib/run"; ` +
      `await evalSuite("audit/workflows/missing.tsx", "audit/evals/pipeline.jsonl", "stale", 1); process.exit(shellLog[0].code)'`);
    expect(r.code).toBe(1);
    expect(r.out).toContain("WORKFLOW_FILE_NOT_FOUND");
    expect(r.out).not.toMatch(/suite stale +\d+\/\d+ passed/);
    expect(r.out).toContain("✗ exit 1");
  });
});

describe("other scripts", () => {
  test("smithers graph renders the harvest workflow without running it", () => {
    const r = ws.run("bin/smithers graph audit/harvest/optimism.tsx");
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(/id: harvest[\s\S]*id: write/);
  });

  test("fireworks dry run builds the dataset and prints the firectl calls", () => {
    const r = ws.run("audit/fireworks/train.sh --dry-run");
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain("dataset: 3 examples");
    expect(r.out).toContain("$ firectl create dataset sc-audit-v1 audit/fireworks/out/train.jsonl");
    expect(r.out).toContain("$ firectl create sftj --base-model accounts/fireworks/models/qwen3-8b");
    const lines = readFileSync(join(ws.dir, "audit/fireworks/out/train.jsonl"), "utf8").trim().split("\n");
    expect(lines.map((l) => JSON.parse(l).messages.at(-1).content)).toEqual(["reentrancy", "tx-origin", "overflow"]);
  });

  test("bin/deck refuses to start without a terminal instead of hanging", () => {
    const r = ws.run("bin/deck < /dev/null", { timeoutMs: 60_000 });
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("needs an interactive terminal");
  });

  test("bin/smithers explains a missing install", () => {
    expect(existsSync(join(ws.dir, "node_modules/smthrs"))).toBe(true);
    const r = ws.run(`mkdir -p bare/bin && cp bin/smithers bare/bin/ && bare/bin/smithers --version; code=$?; rm -rf bare; exit $code`);
    expect(r.code).toBe(1);
    expect(r.out).toContain("Run 'bun install'");
  });
});
