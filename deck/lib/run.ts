import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { C, write } from "./tty";

// Repo root (sc-audit/). Every live command runs from here.
export const ROOT = resolve(import.meta.dir, "../..");

// Every command a slide ran, so `bin/deck --check` can fail on a broken one.
export const shellLog: { cmd: string; code: number }[] = [];

// Run a real shell command on a slide, streaming its output. A failure shows
// on screen instead of crashing the talk. `shown` replaces plumbing the
// audience does not need to read.
export function sh(cmd: string, shown = cmd): Promise<number> {
  write(`\n  ${C.grey}$ ${shown}${C.reset}\n`);
  return new Promise((done) => {
    const p = spawn("bash", ["-o", "pipefail", "-c", cmd], {
      cwd: ROOT,
      stdio: ["ignore", "inherit", "inherit"],
      env: process.env.NO_COLOR ? process.env : { ...process.env, FORCE_COLOR: "1" },
    });
    p.on("close", (code) => {
      const exit = code ?? 1;
      shellLog.push({ cmd: shown, code: exit });
      if (exit !== 0) write(`  ${C.red}✗ exit ${exit}${C.reset}\n`);
      done(exit);
    });
  });
}

// Run a Smithers eval quietly, then print the scoreboard. `smithers eval`
// exits 1 when a case fails, which the demo expects; any other non-zero exit
// means the eval itself broke, so show its log instead of a stale report.
// `passes` is the score the slide narrates; any other score fails the slide.
export async function evalSuite(workflow: string, cases: string, suite: string, passes: number, extra = "") {
  rmSync(resolve(ROOT, ".smithers/evals", `${suite}.json`), { force: true });
  const log = `.smithers/eval-${suite}.log`;
  const evalCmd = `bin/smithers eval ${workflow} --cases ${cases} --suite ${suite} --force${extra ? ` ${extra}` : ""}`;
  await sh(
    `${evalCmd} >${log} 2>&1; ` +
      `[ $? -le 1 ] && bun audit/evals/scoreboard.ts ${suite} --expect ${passes} || { tail -20 ${log}; exit 1; }`,
    evalCmd,
  );
}
