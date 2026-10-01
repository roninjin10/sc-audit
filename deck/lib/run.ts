import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { C, write } from "./tty";

// Repo root (sc-audit/). Every live command runs from here.
export const ROOT = resolve(import.meta.dir, "../..");

// Run a real shell command on a slide, streaming its output.
export function sh(cmd: string): Promise<number> {
  write(`\n  ${C.grey}$ ${cmd}${C.reset}\n`);
  return new Promise((done) => {
    const p = spawn("bash", ["-c", cmd], {
      cwd: ROOT,
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, FORCE_COLOR: "1" },
    });
    p.on("close", (code) => done(code ?? 0));
  });
}

// Run a Smithers eval quietly, then print the scoreboard.
export async function evalSuite(workflow: string, cases: string, suite: string, extra = "") {
  await sh(
    `bin/smithers eval ${workflow} --cases ${cases} --suite ${suite} --force ${extra} >/dev/null 2>&1; ` +
      `bun audit/evals/scoreboard.ts ${suite}`,
  );
}
