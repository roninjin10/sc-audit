// Real end-to-end helpers: no mocks. Each suite runs the real CLI in a fresh
// copy of this repo so it never reads or writes your local smithers.db or eval
// reports, and a stale result can never pass a test.
import { Database } from "bun:sqlite";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const REPO = resolve(import.meta.dir, "..");

export type Result = { code: number; out: string };

export type Workspace = {
  dir: string;
  run: (cmd: string, opts?: { env?: Record<string, string>; timeoutMs?: number }) => Result;
  // Rows a run wrote to one of its output tables (`report`, `scan`, ...).
  rows: <T = Record<string, any>>(table: string, runId: string) => T[];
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

  return {
    dir,
    run(cmd, { env = {}, timeoutMs = 120_000 } = {}) {
      const r = spawnSync("bash", ["-o", "pipefail", "-c", cmd], {
        cwd: dir,
        encoding: "utf8",
        timeout: timeoutMs,
        env: { ...process.env, SMITHERS_NO_BROWSER: "1", NO_COLOR: "1", ...env },
      });
      return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
    },
    rows(table, runId) {
      const db = new Database(join(dir, "smithers.db"), { readonly: true });
      try {
        return db.query(`select * from "${table}" where run_id = ?`).all(runId).map((row: any) => {
          for (const [k, v] of Object.entries(row)) {
            if (typeof v === "string" && /^[[{]/.test(v)) row[k] = JSON.parse(v);
          }
          return row;
        });
      } finally {
        db.close();
      }
    },
    dispose() {
      spawnSync("bin/smithers", ["gateway", "stop"], { cwd: dir });
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

// The eval report `smithers eval` wrote for a suite.
export const evalReport = (ws: Workspace, suite: string) =>
  JSON.parse(readFileSync(join(ws.dir, ".smithers/evals", `${suite}.json`), "utf8"));
