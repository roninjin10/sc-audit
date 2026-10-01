import { Schema } from "effect";

// One finding a scanner reports. This is the contract every step shares.
export const Finding = Schema.Struct({
  kind: Schema.String,
  severity: Schema.Literals(["critical", "high", "medium", "low"]),
  line: Schema.Int,
  title: Schema.String,
  why: Schema.String,
});

export const ScanResult = Schema.Struct({
  kind: Schema.String,
  found: Schema.Boolean,
  findings: Schema.Array(Finding),
});

export const Report = Schema.Struct({
  file: Schema.String,
  kinds: Schema.Array(Schema.String),
  // Sorted, comma-joined kinds, e.g. "reentrancy,tx-origin". Evals match it exactly.
  verdict: Schema.String,
  findingCount: Schema.Int,
  findings: Schema.Array(Finding),
});

export type Finding = typeof Finding.Type;
export type ScanResult = typeof ScanResult.Type;
export type Report = typeof Report.Type;
