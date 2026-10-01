import { numbered, readContract } from "./source";
import type { Scanner } from "../scanners/scanner";
import { toResult } from "../scanners/scanner";

export type Mode = "baseline" | "agent";

// What a scanner Task runs: a compute function (baseline) or a prompt (agent).
export function scanBody(scanner: Scanner, file: string, mode: Mode) {
  const src = readContract(file);
  if (mode === "baseline") return () => toResult(scanner.kind, scanner.baseline(src));
  return [
    `You are a smart contract auditor. ${scanner.prompt}`,
    `Only report kind "${scanner.kind}". The file may contain a fixed version of the`,
    `contract; do not report the fixed version. If there is no issue, return found=false.`,
    "",
    numbered(src),
  ].join("\n");
}
