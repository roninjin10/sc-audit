import { z } from "zod/v4";

// Input to every audit workflow: a contract path relative to the repo root,
// scanned by the regex baseline (offline, free) or the LLM agent.
export const auditInput = z.object({
  file: z.string(),
  mode: z.enum(["baseline", "agent"]).default("baseline"),
});

// One finding a scanner reports. This is the contract every step shares.
export const finding = z.object({
  kind: z.string(),
  severity: z.enum(["critical", "high", "medium", "low"]),
  line: z.number().int(),
  title: z.string(),
  why: z.string(),
});

export const scanResult = z.object({
  kind: z.string(),
  found: z.boolean(),
  findings: z.array(finding),
});

export const report = z.object({
  file: z.string(),
  kinds: z.array(z.string()),
  // Sorted, comma-joined kinds, e.g. "reentrancy,tx-origin". Evals match it exactly.
  verdict: z.string(),
  findingCount: z.number().int(),
  findings: z.array(finding),
});

export type AuditInput = z.infer<typeof auditInput>;
export type Finding = z.infer<typeof finding>;
export type ScanResult = z.infer<typeof scanResult>;
export type Report = z.infer<typeof report>;
