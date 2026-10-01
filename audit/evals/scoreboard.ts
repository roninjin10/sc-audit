// Print a one-screen scoreboard from a Smithers eval report.
//   bun audit/evals/scoreboard.ts pipeline [--expect 1]
// Exits 1 when a case did not finish (crash, logged-out agent): a wrong verdict
// is a result, an unfinished run is a broken eval. --expect N also exits 1
// unless exactly N cases passed, so the deck can check the score it narrates.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "../lib/source";

type Assertion = { name: string; expected?: any };
type Case = { caseId: string; passed: boolean; status: string; output?: any; assertions: Assertion[] };
type EvalReport = { summary: { total: number; passed: number }; durationMs: number; results: Case[] };

// What a case produced and expected: the pipeline's verdict or the scanner's found flag.
const verdictOf = (out: any) => out?.report?.[0]?.verdict ?? String(out?.scan?.[0]?.found);
export const got = (c: Case) => (c.status === "finished" ? verdictOf(c.output) : `run ${c.status}`);
export const want = (c: Case) => verdictOf(c.assertions.find((a) => a.name === "outputContains")?.expected);
export const unfinished = (r: EvalReport) => r.results.filter((c) => c.status !== "finished");

export function scoreboard(suite: string, r: EvalReport) {
  const lines = [`\n  suite ${suite}   ${r.summary.passed}/${r.summary.total} passed   ${r.durationMs}ms\n`];
  for (const c of r.results) {
    const mark = c.passed ? "\x1b[32m✓ PASS\x1b[0m" : "\x1b[31m✗ FAIL\x1b[0m";
    lines.push(`  ${mark}  ${c.caseId.padEnd(22)} want ${want(c).padEnd(12)} got ${got(c)}`);
  }
  return lines.join("\n") + "\n";
}

if (import.meta.main) {
  const suite = process.argv[2] ?? "pipeline";
  const expectIdx = process.argv.indexOf("--expect");
  const expected = expectIdx > 0 ? Number(process.argv[expectIdx + 1]) : undefined;
  const path = resolve(ROOT, ".smithers/evals", `${suite}.json`);
  if (!existsSync(path)) {
    console.error(`No eval report at ${path}. Run \`bin/smithers eval ... --suite ${suite}\` first.`);
    process.exit(1);
  }
  const report: EvalReport = JSON.parse(readFileSync(path, "utf8"));
  console.log(scoreboard(suite, report));
  const broken = unfinished(report);
  if (broken.length) {
    console.error(`${broken.length} case(s) did not finish. Inspect one: bin/smithers inspect <runId>`);
    process.exit(1);
  }
  if (expected !== undefined && report.summary.passed !== expected) {
    console.error(`Expected ${expected}/${report.summary.total} to pass, got ${report.summary.passed}.`);
    process.exit(1);
  }
}
