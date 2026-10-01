// Turn eval cases into a Fireworks fine-tuning dataset (chat JSONL).
// The eval set IS the training set's seed: same contracts, same verdicts.
//   bun audit/fireworks/to-dataset.ts > audit/fireworks/out/train.jsonl
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { numbered, readContract, ROOT } from "../lib/source";

export const CASE_FILES = ["audit/evals/pipeline.jsonl", "audit/harvest/out/optimism.jsonl"];

export const SYSTEM = "You audit Solidity. Reply with the comma-separated vulnerability kinds.";

// One chat example per pipeline case: numbered contract in, exact verdict out.
// Cases whose contract is not on disk are skipped and reported on stderr.
export function toExamples(caseFiles = CASE_FILES) {
  const examples: object[] = [];
  for (const f of caseFiles) {
    const path = resolve(ROOT, f);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
      const c = JSON.parse(line);
      const verdict = c.expected.outputContains.report[0].verdict;
      let src: string;
      try { src = readContract(c.input.file); } catch (e) {
        console.error(`skip ${c.id}: ${(e as Error).message}`);
        continue;
      }
      examples.push({
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: numbered(src) },
          { role: "assistant", content: verdict },
        ],
      });
    }
  }
  return examples;
}

if (import.meta.main) {
  for (const e of toExamples()) console.log(JSON.stringify(e));
}
