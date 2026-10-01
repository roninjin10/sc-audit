import type { Report, ScanResult } from "./schema.ts";

// Merge every scanner's result into one report.
export function buildReport(file: string, scans: ReadonlyArray<ScanResult>): Report {
  const findings = scans.flatMap((s) => s.findings);
  const kinds = [...new Set(findings.map((f) => f.kind))].sort();
  return { file, kinds, verdict: kinds.join(","), findingCount: findings.length, findings };
}
