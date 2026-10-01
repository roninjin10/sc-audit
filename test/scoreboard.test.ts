import { describe, expect, test } from "bun:test";
import { type EvalRun, passed, scoreboard, unfinished } from "../evals/scoreboard.ts";

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");
const scored = (name: string, score: number, want: object, got: object) =>
  ({ case: name, observations: [{ kind: "score" as const, score, meta: { want, got } }] });
const run = (cases: EvalRun["cases"]): EvalRun => ({ runId: "pipeline-1", suite: "pipeline", cases });

const pass = scored("reentrancy-classic", 1, { verdict: "reentrancy" }, { verdict: "reentrancy" });
const wrong = scored("negative-tx-origin", 0, { found: false }, { found: true });
const crashed = { case: "logged-out", error: { message: "run-9 failed: Claude Code is not signed in\nmore" }, observations: [] };
const unscored = { case: "scorer-threw", observations: [{ kind: "inconclusive" as const, reason: "scorer failed: boom" }] };

describe("scoreboard", () => {
  test("shows pass/fail with want and got per case", () => {
    const out = strip(scoreboard(run([pass, wrong])));
    expect(out).toContain("suite pipeline   1/2 passed   pipeline-1");
    expect(out).toMatch(/✓ PASS {2}reentrancy-classic +want reentrancy +got reentrancy/);
    expect(out).toMatch(/✗ FAIL {2}negative-tx-origin +want false +got true/);
  });

  test("a case that did not finish shows its error's first line", () => {
    expect(strip(scoreboard(run([crashed])))).toMatch(/✗ FAIL {2}logged-out +want \? +got error: run-9 failed: Claude Code is not signed in$/m);
  });

  test("an inconclusive score is a broken eval, not a wrong answer", () => {
    expect(strip(scoreboard(run([unscored])))).toMatch(/✗ FAIL {2}scorer-threw +want \? +got inconclusive: scorer failed: boom$/m);
    expect(unfinished(run([pass, unscored])).map((c) => c.case)).toEqual(["scorer-threw"]);
    expect(passed(unscored)).toBe(false);
  });

  test("a wrong verdict is a result; an unfinished case is a broken eval", () => {
    expect(passed(pass)).toBe(true);
    expect(passed(wrong)).toBe(false);
    expect(unfinished(run([pass, wrong]))).toEqual([]);
    expect(unfinished(run([pass, crashed])).map((c) => c.case)).toEqual(["logged-out"]);
  });
});
