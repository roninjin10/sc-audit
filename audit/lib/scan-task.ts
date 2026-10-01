import type { Scanner } from "../scanners/scanner";
import { toResult } from "../scanners/scanner";
import type { AuditInput } from "./schema";
import { numbered, readContract } from "./source";

// What a scanner Task runs: a compute function (baseline) or a prompt (agent).
// Pair it with `agent={input.mode === "agent" ? auditor : undefined}`.
export function scanBody(scanner: Scanner, input: AuditInput) {
  const src = readContract(input.file);
  if (input.mode !== "agent") return () => toResult(scanner.kind, scanner.baseline(src));
  return [
    `You are a smart contract auditor. ${scanner.prompt}`,
    `Only report kind "${scanner.kind}". The file may contain a fixed version of the`,
    `contract; do not report the fixed version. If there is no issue, return found=false.`,
    "",
    numbered(src),
  ].join("\n");
}
