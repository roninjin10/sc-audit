import type { Report, ScanResult } from "./schema";

// Merge every scanner's result into one report row.
export function buildReport(file: string, scans: ScanResult[]): Report {
  const findings = scans.flatMap((s) => s.findings);
  const kinds = [...new Set(findings.map((f) => f.kind))].sort();
  return { file, kinds, verdict: kinds.join(","), findingCount: findings.length, findings };
}
