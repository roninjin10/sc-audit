import { evalSuite, sh } from "../lib/run";
import { C, bullet, nvim, write } from "../lib/tty";
import type { Slide } from "../lib/types";

export const EVALS: Slide[] = [
  {
    title: "EVAL-DRIVEN DEVELOPMENT",
    subtitle: "Write the case first. Watch it fail. Then change the prompt.",
    render: () => {
      nvim("audit/evals/pipeline.jsonl", "3 cases: contract → exact verdict");
      nvim("audit/evals/README.md", "TODO list: 50+ more cases");
      write(`\n   ${C.dim}{"input":{"file":"...txorigin.sol"},${C.reset}\n`);
      write(`   ${C.dim} "expected":{"outputContains":{"report":[{"verdict":"tx-origin"}]}}}${C.reset}\n`);
      bullet("exact verdicts: a false positive fails as loudly as a miss");
    },
  },
  {
    title: "EVAL THE WHOLE PIPELINE",
    subtitle: "Live: smithers eval runs every case as a real, durable run.",
    live: true,
    render: async () => {
      await evalSuite("audit/workflows/audit.tsx", "audit/evals/pipeline.jsonl", "pipeline", 1);
      write(`   ${C.yellow}The regex baseline flags every .call{value:} as reentrancy.${C.reset}\n`);
      write(`   ${C.dim}Which step is wrong? Eval the step on its own.${C.reset}\n`);
    },
  },
  {
    title: "EVAL ONE STEP",
    subtitle: "Live: the reentrancy scanner alone, regex baseline.",
    live: true,
    render: async () => {
      nvim("audit/workflows/scan-reentrancy.tsx", "one Task, same scanner code");
      await evalSuite("audit/workflows/scan-reentrancy.tsx", "audit/evals/reentrancy.jsonl", "reentrancy", 2);
    },
  },
  {
    title: "SAME STEP, LLM SCANNER",
    subtitle: "Live: flip mode to agent. Claude reads the contract.",
    live: true,
    render: async () => {
      await evalSuite(
        "audit/workflows/scan-reentrancy.tsx", "audit/evals/reentrancy.agent.jsonl", "reentrancy-agent", 3, "-j 3",
      );
      bullet("baseline 2/3 → agent 3/3, measured, not vibes");
      bullet("step evals are fast and cheap; pipeline evals catch integration bugs");
    },
  },
  {
    title: "GROW THE EVAL SET",
    subtitle: "Harvest real findings from Optimism's published audits.",
    live: true,
    render: async () => {
      nvim("audit/harvest/optimism.tsx", "one agent task + one compute task");
      nvim("audit/harvest/write-cases.ts", "download contracts, write cases");
      await sh("bin/smithers graph audit/harvest/optimism.tsx 2>/dev/null | grep -E '^ +id: [a-z]+$'");
      write(`\n   ${C.dim}run it: bin/smithers up audit/harvest/optimism.tsx --allow-network${C.reset}\n`);
      bullet("a human reviews harvest/out/ before cases move into evals/");
    },
  },
];
