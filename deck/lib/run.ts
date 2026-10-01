import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { C, write } from "./tty.ts";

// Repo root (sc-audit/). Every live command runs from here.
export const ROOT = resolve(import.meta.dirname, "../..");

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

// Run a Smithers eval suite quietly, then print the scoreboard for exactly that
// run, so a crashed eval can never show an older report. `passes` is the score
// the slide narrates; any other score fails the slide.
export async function evalSuite(suite: string, passes: number) {
  const runId = `${suite}-${Date.now()}`;
  const log = `.flows/eval-${suite}.log`;
  const evalCmd = `bin/smithers eval run ${suite}`;
  await sh(
    `mkdir -p .flows && ${evalCmd} --run-id ${runId} --silent >${log} 2>&1 || { tail -20 ${log}; exit 1; }; ` +
      `bun evals/scoreboard.ts ${runId} --expect ${passes}`,
    evalCmd,
  );
}
