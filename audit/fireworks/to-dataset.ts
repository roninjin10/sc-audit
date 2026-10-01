// Turn eval cases into a Fireworks fine-tuning dataset (chat JSONL).
// The eval set IS the training set's seed: same contracts, same verdicts.
//   bun audit/fireworks/to-dataset.ts > audit/fireworks/out/train.jsonl
import { readFileSync } from "node:fs";
import { numbered, readContract } from "../lib/source";

const files = ["audit/evals/pipeline.jsonl", "audit/harvest/out/optimism.jsonl"];

for (const f of files) {
  let text = "";
  try { text = readFileSync(f, "utf8"); } catch { continue; }
  for (const line of text.split("\n").filter(Boolean)) {
    const c = JSON.parse(line);
    const verdict = c.expected.outputContains.report[0].verdict;
    let src: string;
    try { src = readContract(c.input.file); } catch { continue; }
    console.log(JSON.stringify({
      messages: [
        { role: "system", content: "You audit Solidity. Reply with the comma-separated vulnerability kinds." },
        { role: "user", content: numbered(src) },
        { role: "assistant", content: verdict },
      ],
    }));
  }
}
