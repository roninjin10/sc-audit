import { z } from "zod/v4";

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

export type Finding = z.infer<typeof finding>;
export type ScanResult = z.infer<typeof scanResult>;
