// Print a one-screen scoreboard from a Smithers eval report.
//   bun audit/evals/scoreboard.ts pipeline
import { readFileSync } from "node:fs";

const suite = process.argv[2] ?? "pipeline";
const r = JSON.parse(readFileSync(`.smithers/evals/${suite}.json`, "utf8"));
const got = (c: any) => c.output?.report?.[0]?.verdict ?? String(c.output?.scan?.[0]?.found);
const want = (c: any) => {
  const oc = c.assertions.find((a: any) => a.name === "outputContains")?.expected ?? {};
  return oc.report?.[0]?.verdict ?? String(oc.scan?.[0]?.found);
};

console.log(`\n  suite ${suite}   ${r.summary.passed}/${r.summary.total} passed   ${r.durationMs}ms\n`);
for (const c of r.results) {
  const mark = c.passed ? "\x1b[32m✓ PASS\x1b[0m" : "\x1b[31m✗ FAIL\x1b[0m";
  console.log(`  ${mark}  ${c.caseId.padEnd(22)} want ${want(c).padEnd(12)} got ${got(c)}`);
}
console.log("");
