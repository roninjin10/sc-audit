import { mkdirSync, writeFileSync } from "node:fs";

// Write harvested findings as eval cases next to audit/evals/*.jsonl.
// A human reviews harvest/out/ before cases move into audit/evals/.
export function writeCases(cases: { id: string; kind: string; file: string; source: string }[]) {
  mkdirSync("audit/harvest/out", { recursive: true });
  const path = "audit/harvest/out/optimism.jsonl";
  const lines = cases.map((c) =>
    JSON.stringify({
      id: `op-${c.id}`,
      input: { file: c.file },
      expected: { status: "finished", outputContains: { report: [{ verdict: c.kind }] } },
      metadata: { source: c.source },
    }),
  );
  writeFileSync(path, lines.join("\n") + "\n");
  return { path, count: lines.length };
}
