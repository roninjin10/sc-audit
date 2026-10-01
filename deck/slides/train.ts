import { sh } from "../lib/run";
import { C, bullet, nvim, write } from "../lib/tty";
import type { Slide } from "../lib/types";

export const TRAIN: Slide[] = [
  {
    title: "EVALS BECOME TRAINING DATA",
    subtitle: "Live: fine-tune a small model on Fireworks. No Smithers here.",
    live: true,
    render: async () => {
      nvim("audit/fireworks/to-dataset.ts", "eval case → chat example");
      nvim("audit/fireworks/train.sh", "firectl create dataset + sftj");
      await sh("audit/fireworks/train.sh --dry-run");
      await sh("head -c 240 audit/fireworks/out/train.jsonl; echo");
      write("\n");
      bullet("same evals score the tuned model: swap lib/agent.ts, rerun");
      bullet("ship it only if it beats Claude on audit/evals/");
    },
  },
];
