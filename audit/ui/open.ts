// Render a finished audit run as an HTML report and open it.
//   bin/report            # the newest completed audit run
//   bin/report <runId>
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "../lib/source.ts";
import { renderReport } from "./report.tsx";

const smithers = (...args: string[]) => {
  const r = spawnSync(resolve(ROOT, "bin/smithers"), [...args, "--format", "json"], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`smithers ${args.join(" ")}: ${r.stderr.trim() || r.stdout.trim()}`);
  return JSON.parse(r.stdout);
};

function newestAuditRun(): string {
  const { items } = smithers("runs", "list", "--flow", "audit", "--status", "completed", "--sort", "newest", "--limit", "1");
  if (!items.length) throw new Error("No completed audit run yet. Run: bin/smithers flow start audit --data '{\"file\":\"...\"}' --wait");
  return items[0].runId;
}

try {
  const runId = process.argv[2] ?? newestAuditRun();
  const run = smithers("runs", "show", runId);
  const text = run.diagnosis?.nativeResolution?.result?.text;
  if (run.flowId !== "audit" || run.status !== "completed" || typeof text !== "string") {
    throw new Error(`${runId} is not a completed audit run (${run.flowId} ${run.status}).`);
  }
  const out = resolve(ROOT, "audit/ui/out", `${runId}.html`);
  mkdirSync(resolve(out, ".."), { recursive: true });
  writeFileSync(out, renderReport(JSON.parse(text), runId));
  console.log(`report: ${out}`);
  if (process.env.SMITHERS_NO_BROWSER !== "1") spawnSync(process.platform === "darwin" ? "open" : "xdg-open", [out]);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
