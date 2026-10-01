// Print a one-screen scoreboard from a saved `smthrs eval run`.
//   bun evals/scoreboard.ts <runId> [--expect 1]
// Exits 1 when a case did not finish (crash, logged-out agent): a wrong verdict
// is a result, an unfinished run is a broken eval. --expect N also exits 1
// unless exactly N cases passed, so the deck can check the score it narrates.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "../audit/lib/source.ts";

type Observation = { kind: "score" | "inconclusive"; score?: number; reason?: string; meta?: { want: unknown; got: unknown } };
type CaseResult = { case: string; error?: { message: string } | null; observations: Observation[] };
export type EvalRun = { runId: string; suite: string; cases: CaseResult[] };

const show = (v: unknown) => (v && typeof v === "object" ? Object.values(v).map(String).join(",") : String(v));
// A case with an error, no observation, or an inconclusive one measured nothing.
const broken = (c: CaseResult) => !!c.error || c.observations.length === 0 || c.observations.some((o) => o.kind !== "score");
export const passed = (c: CaseResult) => !broken(c) && c.observations.every((o) => o.score === 1);
export const unfinished = (r: EvalRun) => r.cases.filter(broken);

export function scoreboard(r: EvalRun) {
  const lines = [`\n  suite ${r.suite}   ${r.cases.filter(passed).length}/${r.cases.length} passed   ${r.runId}\n`];
  for (const c of r.cases) {
    const mark = passed(c) ? "\x1b[32m✓ PASS\x1b[0m" : "\x1b[31m✗ FAIL\x1b[0m";
    const meta = c.observations[0]?.meta;
    const inconclusive = c.observations.find((o) => o.kind !== "score");
    const got = c.error ? `error: ${c.error.message.split("\n")[0]}`
      : inconclusive ? `inconclusive: ${inconclusive.reason}`
      : c.observations.length === 0 ? "no observation" : show(meta?.got);
    lines.push(`  ${mark}  ${c.case.padEnd(22)} want ${show(meta?.want ?? "?").padEnd(12)} got ${got}`);
  }
  return lines.join("\n") + "\n";
}

if (import.meta.main) {
  const runId = process.argv[2];
  const path = resolve(ROOT, ".flows/evals/runs", `${runId}.json`);
  if (!runId || !existsSync(path)) {
    console.error(`No saved eval run at ${path}. Run \`bin/smithers eval run <suite> --run-id <id>\` first.`);
    process.exit(1);
  }
  const run: EvalRun = JSON.parse(readFileSync(path, "utf8"));
  console.log(scoreboard(run));
  const expectIdx = process.argv.indexOf("--expect");
  const expected = expectIdx > 0 ? Number(process.argv[expectIdx + 1]) : undefined;
  const broken = unfinished(run);
  if (broken.length) {
    console.error(`${broken.length} case(s) did not finish or could not be scored.`);
    process.exit(1);
  }
  const score = run.cases.filter(passed).length;
  if (expected !== undefined && score !== expected) {
    console.error(`Expected ${expected}/${run.cases.length} to pass, got ${score}.`);
    process.exit(1);
  }
}
