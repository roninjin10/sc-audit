import { describe, expect, test } from "bun:test";
import { scoreboard, unfinished } from "../audit/evals/scoreboard";

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");
const report = (results: any[]) => ({ summary: { total: results.length, passed: results.filter((r) => r.passed).length }, durationMs: 1200, results });

const pass = {
  caseId: "reentrancy-classic", passed: true, status: "finished",
  output: { report: [{ verdict: "reentrancy" }] },
  assertions: [{ name: "outputContains", expected: { report: [{ verdict: "reentrancy" }] } }],
};
const wrongVerdict = {
  caseId: "negative-tx-origin", passed: false, status: "finished",
  output: { scan: [{ found: true }] },
  assertions: [{ name: "status" }, { name: "outputContains", expected: { scan: [{ found: false }] } }],
};
const crashed = { ...wrongVerdict, caseId: "logged-out", status: "failed", output: {} };

describe("scoreboard", () => {
  test("shows pass/fail with want and got per case", () => {
    const out = strip(scoreboard("pipeline", report([pass, wrongVerdict])));
    expect(out).toContain("suite pipeline   1/2 passed   1200ms");
    expect(out).toMatch(/✓ PASS {2}reentrancy-classic +want reentrancy +got reentrancy/);
    expect(out).toMatch(/✗ FAIL {2}negative-tx-origin +want false +got true/);
  });

  test("a run that did not finish shows its status, not a verdict", () => {
    expect(strip(scoreboard("s", report([crashed])))).toMatch(/✗ FAIL {2}logged-out +want false +got run failed/);
  });

  test("a wrong verdict is a result; an unfinished run is a broken eval", () => {
    expect(unfinished(report([pass, wrongVerdict]))).toEqual([]);
    expect(unfinished(report([pass, crashed])).map((c) => c.caseId)).toEqual(["logged-out"]);
  });
});
