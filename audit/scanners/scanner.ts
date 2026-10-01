import type { Finding, ScanResult } from "../lib/schema.ts";

// A scanner is a prompt for the agent plus a cheap regex baseline.
// The baseline keeps the demo offline and gives the LLM a score to beat.
export type Scanner = {
  kind: string;
  prompt: string;
  baseline: (src: string) => Finding[];
};

export const lineOf = (src: string, re: RegExp) =>
  src.split("\n").findIndex((l) => re.test(l)) + 1;

export const toResult = (kind: string, findings: Finding[]): ScanResult => ({
  kind,
  found: findings.length > 0,
  findings,
});
