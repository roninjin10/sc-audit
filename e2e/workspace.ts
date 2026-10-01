// Real end-to-end helpers: no mocks. Each suite runs the real CLI in a fresh
// copy of this repo, with its own .flows/ state, so it never reads or writes
// your local runs and a stale result can never pass a test.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const REPO = resolve(import.meta.dirname, "..");

export type Result = { code: number; out: string };
export type Run = { runId: string; status: string; output?: any; cause?: string };

export type Workspace = {
  dir: string;
  run: (cmd: string, opts?: { env?: Record<string, string>; timeoutMs?: number }) => Result;
  // Start a flow, wait for it to settle, and read back its result.
  flow: (flow: string, data: object, opts?: { timeoutMs?: number }) => Run & { code: number; out: string };
  // The artifact `smthrs eval run --run-id <id>` saved.
  evalRun: (runId: string) => any;
  dispose: () => void;
};

// Tracked and new-but-not-ignored files: what a fork of the working tree holds.
function repoFiles() {
  const r = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: REPO, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ls-files failed: ${r.stderr}`);
  return r.stdout.split("\n").filter((f) => f && f !== "DeFiVulnLabs" && !f.startsWith("DeFiVulnLabs/"));
}

export function createWorkspace(): Workspace {
  const dir = mkdtempSync(join(tmpdir(), "sc-audit-e2e-"));
  for (const f of repoFiles()) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    cpSync(join(REPO, f), join(dir, f));
  }
  // Read-only inputs are shared, not copied.
  symlinkSync(join(REPO, "node_modules"), join(dir, "node_modules"));
  symlinkSync(join(REPO, "DeFiVulnLabs"), join(dir, "DeFiVulnLabs"));

  const run: Workspace["run"] = (cmd, { env = {}, timeoutMs = 300_000 } = {}) => {
    const r = spawnSync("bash", ["-o", "pipefail", "-c", cmd], {
      cwd: dir,
      encoding: "utf8",
      timeout: timeoutMs,
      env: { ...process.env, SMITHERS_NO_BROWSER: "1", NO_COLOR: "1", ...env },
    });
    return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };

  return {
    dir,
    run,
    flow(flow, data, { timeoutMs = 600_000 } = {}) {
      const started = run(`bin/smithers flow start ${flow} --data '${JSON.stringify(data)}' --wait --format json`, { timeoutMs });
      const runId = /"runId":\s*"([^"]+)"/.exec(started.out)?.[1];
      if (!runId) throw new Error(`no run id from flow start:\n${started.out}`);
      const show = JSON.parse(run(`bin/smithers runs show ${runId} --format json 2>/dev/null`).out);
      const text = show.diagnosis?.nativeResolution?.result?.text;
      return {
        ...started,
        runId,
        status: show.status,
        output: show.status === "completed" && typeof text === "string" ? JSON.parse(text) : undefined,
        cause: show.diagnosis?.cause,
      };
    },
    evalRun: (runId) => JSON.parse(readFileSync(join(dir, ".flows/evals/runs", `${runId}.json`), "utf8")),
    dispose: () => rmSync(dir, { recursive: true, force: true }),
  };
}

export const scores = (artifact: any) =>
  Object.fromEntries(artifact.cases.map((c: any) => [c.case, c.error ? "error" : c.observations[0].score]));
