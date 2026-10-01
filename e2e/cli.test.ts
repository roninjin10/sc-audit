// The audit pipeline through the real Smithers 1.x CLI, regex baseline only:
// no LLM, no network, no mocks.
import { afterAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createWorkspace, scores } from "./workspace";

const ws = createWorkspace();
afterAll(() => ws.dispose());

describe("smthrs flow start", () => {
  test("audits a contract and records the report as the run's result", () => {
    const r = ws.flow("audit", { file: "DeFiVulnLabs/src/test/Reentrancy.sol" });
    expect(r.code, r.out).toBe(0);
    expect(r.status).toBe("completed");
    expect(r.output).toMatchObject({ file: "DeFiVulnLabs/src/test/Reentrancy.sol", verdict: "reentrancy", findingCount: 1 });
    const src = readFileSync(join(ws.dir, r.output.file), "utf8").split("\n");
    expect(src[r.output.findings[0].line - 1]).toContain(".call{value:");
  });

  test("a missing contract fails the run with a readable cause", () => {
    const r = ws.flow("audit", { file: "contracts/nope.sol" });
    expect(r.code).toBe(1);
    expect(r.status).toBe("failed");
    expect(r.out).toContain("Contract not found: contracts/nope.sol");
  });

  test("an unknown mode is refused before anything runs", () => {
    const before = ws.run("bin/smithers runs count --format json").out;
    const r = ws.run(`bin/smithers flow start audit --data '{"file":"a.sol","mode":"magic"}' --wait`);
    expect(r.code).not.toBe(0);
    expect(r.out).toContain(`Expected \\"baseline\\" | \\"agent\\"`);
    expect(ws.run("bin/smithers runs count --format json").out).toBe(before);
  });

  test("a failed agent case reports the run's own cause", () => {
    // The contract read fails before any model call, so this costs nothing.
    const r = ws.run(`bun -e 'import { runFlow } from "./audit/lib/run-flow.ts"; ` +
      `console.log(JSON.stringify(await runFlow("audit", { file: "missing.sol", mode: "agent" })))'`);
    expect(r.code, r.out).toBe(0);
    expect(JSON.parse(r.out.trim().split("\n").at(-1)!)).toMatchObject({
      status: "failed",
      cause: "Contract not found: missing.sol. Paths are relative to the repo root.",
    });
  });
});

describe("smthrs eval run", () => {
  // The talk's story: the regex baseline over-reports reentrancy.
  test("pipeline suite: baseline passes 1/3, failing on the reentrancy false positive", () => {
    const r = ws.run("bin/smithers eval run pipeline --run-id e2e-pipeline --silent");
    expect(r.code, r.out).toBe(0);
    const artifact = ws.evalRun("e2e-pipeline");
    expect(scores(artifact)).toEqual({ "reentrancy-classic": 1, "tx-origin-wallet": 0, "overflow-timelock": 0 });
    expect(artifact.cases.map((c: any) => c.observations[0].meta.got.verdict)).toEqual(["reentrancy", "reentrancy,tx-origin", "overflow,reentrancy"]);
  });

  test("reentrancy step suite: baseline passes 2/3; the scoreboard checks the narrated score", () => {
    expect(ws.run("bin/smithers eval run reentrancy --run-id e2e-reentrancy --silent").code).toBe(0);
    expect(scores(ws.evalRun("e2e-reentrancy"))).toEqual({ "positive-classic": 1, "positive-erc777": 1, "negative-tx-origin": 0 });

    const board = ws.run("bun evals/scoreboard.ts e2e-reentrancy --expect 2");
    expect(board.code, board.out).toBe(0);
    expect(board.out).toContain("suite reentrancy   2/3 passed   e2e-reentrancy");
    expect(board.out).toMatch(/FAIL\x1b\[0m {2}negative-tx-origin +want false +got true/);
    const wrong = ws.run("bun evals/scoreboard.ts e2e-reentrancy --expect 3");
    expect(wrong.code).toBe(1);
    expect(wrong.out).toContain("Expected 3/3 to pass, got 2.");
  });

  // The deck once printed the previous run's scoreboard when an eval crashed.
  test("the deck's eval demo shows the crash, not an older report", () => {
    const r = ws.run(`bun -e 'import { evalSuite, shellLog } from "./deck/lib/run.ts"; ` +
      `await evalSuite("no-such-suite", 1); process.exit(shellLog[0].code)'`);
    expect(r.code).toBe(1);
    expect(r.out).toContain("✗ exit 1");
    expect(r.out).not.toMatch(/suite \S+ +\d+\/\d+ passed/);
  });
});

describe("other scripts", () => {
  test("smthrs flow plan shows the harvest's steps without running them", () => {
    const r = ws.run(`bin/smithers flow plan harvest-optimism --data '{"reports":3}' | grep -E '^ {8}action: '`);
    expect(r.code, r.out).toBe(0);
    expect(r.out.trim().split("\n").map((l) => l.trim())).toEqual([
      "action: harvest/Reports", "action: harvest/Harvest", "action: harvest/Harvest", "action: harvest/Harvest", "action: harvest/Write",
    ]);
  });

  test("bin/report renders the newest audit run as an HTML page", () => {
    const r = ws.run("bin/report");
    expect(r.code, r.out).toBe(0);
    const path = /report: (\S+)/.exec(r.out)![1];
    expect(readFileSync(path, "utf8")).toContain("SC-01 External call before state update");
  });

  test("fireworks dry run builds the dataset and prints the firectl calls", () => {
    const r = ws.run("audit/fireworks/train.sh --dry-run");
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain("dataset: 3 examples");
    expect(r.out).toContain("$ firectl create dataset sc-audit-v1 audit/fireworks/out/train.jsonl");
    const lines = readFileSync(join(ws.dir, "audit/fireworks/out/train.jsonl"), "utf8").trim().split("\n");
    expect(lines.map((l) => JSON.parse(l).messages.at(-1).content)).toEqual(["reentrancy", "tx-origin", "overflow"]);
  });

  test("bin/deck refuses to start without a terminal instead of hanging", () => {
    const r = ws.run("bin/deck < /dev/null", { timeoutMs: 120_000 });
    expect(r.code).not.toBe(0);
    expect(r.out).toContain("needs an interactive terminal");
  });

  test("bin/smithers and the link script explain a missing Smithers install", () => {
    const cli = ws.run(`mkdir -p bare/bin && cp bin/smithers bare/bin/ && bare/bin/smithers --version; code=$?; rm -rf bare; exit $code`);
    expect(cli.code).toBe(1);
    expect(cli.out).toContain("Build Smithers 1.x (see README), then run 'bun install' here.");
    const link = ws.run("node scripts/link-smithers.mjs", { env: { SMITHERS_HOME: "/nonexistent" } });
    expect(link.code).toBe(1);
    expect(link.out).toContain("no installed Smithers 1.x checkout at /nonexistent");
  });
});
