import { sh } from "../lib/run";
import { C, box, bullet, nvim, write } from "../lib/tty";
import type { Slide } from "../lib/types";

export const PIPELINE: Slide[] = [
  {
    title: "THE PROBLEM",
    subtitle: "Audit Solidity with agents. Know that it works.",
    render: () => {
      write(`   ${C.dim}DeFiVulnLabs/src/test/${C.reset}  50+ contracts, each one known bug\n\n`);
      write(`   ┌────────────┐   ┌─────────────────────┐   ┌──────────┐\n`);
      write(`   │ contract   │──▶│ <Parallel> scanners │──▶│ report   │──▶ custom UI\n`);
      write(`   └────────────┘   │  reentrancy         │   └──────────┘\n`);
      write(`                    │  tx-origin          │\n`);
      write(`                    │  overflow           │\n`);
      write(`                    └─────────────────────┘\n`);
      write(`\n   ${C.yellow}Rule: no prompt change without an eval that proves it.${C.reset}\n`);
    },
  },
  {
    title: "THE LAYOUT",
    subtitle: "Small files. One idea each.",
    render: () => {
      write(`   audit/
     workflows/  audit.tsx · scan-reentrancy.tsx
     scanners/   reentrancy.ts · tx-origin.ts · overflow.ts
     lib/        schema.ts · scan-task.ts · report.ts · agent.ts · source.ts
     evals/      pipeline.jsonl · reentrancy.jsonl · scoreboard.ts
     harvest/    optimism.tsx          ${C.dim}grow the eval set${C.reset}
     fireworks/  to-dataset.ts · train.sh
     ui/         report.tsx            ${C.dim}custom Smithers UI${C.reset}
   deck/         this slideshow        ${C.dim}also a Smithers workflow${C.reset}\n`);
    },
  },
  {
    title: "THE WORKFLOW",
    subtitle: "Every scanner in parallel, then one report task.",
    render: () => {
      nvim("audit/workflows/audit.tsx", "the whole pipeline, ~40 lines");
      nvim("audit/scanners/reentrancy.ts", "prompt for the LLM + regex baseline");
      nvim("audit/lib/schema.ts", "the contract between steps");
    },
  },
  {
    title: "RUN IT",
    subtitle: "Live: audit one contract.",
    live: true,
    render: async () => {
      await sh(
        `bin/smithers up audit/workflows/audit.tsx --run-id live-$(date +%s) ` +
          `--input '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}' 2>&1 | grep -aE "\] (✓|✗)"`,
      );
      bullet("each scanner is a row in SQLite; kill it mid-run and resume");
    },
  },
];
