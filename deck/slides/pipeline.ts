import { sh } from "../lib/run.ts";
import { C, box, bullet, nvim, write } from "../lib/tty.ts";
import type { Slide } from "../lib/types.ts";

export const PIPELINE: Slide[] = [
  {
    title: "THE PROBLEM",
    subtitle: "Audit Solidity with agents. Know that it works.",
    render: () => {
      write(`   ${C.dim}DeFiVulnLabs/src/test/${C.reset}  50+ contracts, each one known bug\n\n`);
      write(`   ┌────────────┐   ┌─────────────────────┐   ┌──────────┐\n`);
      write(`   │ contract   │──▶│ Node.all scanners   │──▶│ report   │──▶ HTML report\n`);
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
      write(`   flows/        audit · scan-reentrancy · harvest-optimism · deck
   evals/        pipeline · reentrancy · reentrancy-agent  ${C.dim}*.eval.ts + JSONL${C.reset}
   audit/
     scanners/   reentrancy.ts · tx-origin.ts · overflow.ts
     lib/        schema.ts · report.ts · agent.ts · source.ts
     harvest/    reports.ts · write-cases.ts  ${C.dim}grow the eval set${C.reset}
     fireworks/  to-dataset.ts · train.sh
     ui/         report.tsx            ${C.dim}the run as an HTML report${C.reset}
   deck/         this slideshow        ${C.dim}also a Smithers flow${C.reset}\n`);
    },
  },
  {
    title: "THE WORKFLOW",
    subtitle: "Every scanner in parallel, then one report task.",
    render: () => {
      nvim("flows/audit/flow.ts", "the whole pipeline: actions, then the flow");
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
        `bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}' ` +
          `--wait --audience human --ui plain 2>&1 | grep -aE "^Run |completed|failed"`,
      );
      bullet("each step's result is journaled; kill it mid-run and resume");
    },
  },
];
