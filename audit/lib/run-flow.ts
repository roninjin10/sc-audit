import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { ROOT } from "./source.ts";

const exec = promisify(execFile);
const BIN = resolve(ROOT, "bin/smithers");

export type FlowRun = { runId: string; status: string; output?: unknown; cause?: string };

// A failed run exits 1 and still prints its JSON, so read stdout either way.
const json = async (args: string[]) => {
  const { stdout } = await exec(BIN, [...args, "--format", "json"], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 })
    .catch((e: { stdout?: string }) => ({ stdout: e.stdout ?? "" }));
  return JSON.parse(stdout);
};

// Start a flow as a real, durable run through the CLI, wait for it to settle,
// and read back its result. A run that did not complete has a cause instead.
export async function runFlow(flow: string, data: unknown): Promise<FlowRun> {
  const { runId } = await json(["flow", "start", flow, "--data", JSON.stringify(data), "--wait"]);
  const run = await json(["runs", "show", runId]);
  const text = run.diagnosis?.nativeResolution?.result?.text;
  return run.status === "completed" && typeof text === "string"
    ? { runId, status: run.status, output: JSON.parse(text) }
    : { runId, status: run.status, cause: String(run.diagnosis?.cause ?? "no result recorded").split("\n")[0] };
}
