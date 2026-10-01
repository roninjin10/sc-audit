import { evalSuite, sh } from "../lib/run.ts";
import { C, bullet, nvim, write } from "../lib/tty.ts";
import type { Slide } from "../lib/types.ts";

export const EVALS: Slide[] = [
  {
    title: "EVAL-DRIVEN DEVELOPMENT",
    subtitle: "Write the case first. Watch it fail. Then change the prompt.",
    render: () => {
      nvim("evals/pipeline.jsonl", "3 cases: contract → exact verdict");
      nvim("evals/pipeline.eval.ts", "the suite: cases + flow + one scorer");
      write(`\n   ${C.dim}{"name":"tx-origin-wallet","input":{"file":"...txorigin.sol"},${C.reset}\n`);
      write(`   ${C.dim} "expected":{"verdict":"tx-origin"}}${C.reset}\n`);
      bullet("exact verdicts: a false positive fails as loudly as a miss");
    },
  },
  {
    title: "EVAL THE WHOLE PIPELINE",
    subtitle: "Live: smthrs eval runs every case through the real flow.",
    live: true,
    render: async () => {
      await evalSuite("pipeline", 1);
      write(`   ${C.yellow}The regex baseline flags every .call{value:} as reentrancy.${C.reset}\n`);
      write(`   ${C.dim}Which step is wrong? Eval the step on its own.${C.reset}\n`);
    },
  },
  {
    title: "EVAL ONE STEP",
    subtitle: "Live: the reentrancy scanner alone, regex baseline.",
    live: true,
    render: async () => {
      nvim("flows/scan-reentrancy/flow.ts", "one step, same actions");
      await evalSuite("reentrancy", 2);
    },
  },
  {
    title: "SAME STEP, LLM SCANNER",
    subtitle: "Live: flip mode to agent. Claude reads the contract.",
    live: true,
    render: async () => {
      nvim("evals/reentrancy-agent.eval.ts", "same cases, mode: agent");
      await evalSuite("reentrancy-agent", 3);
      bullet("baseline 2/3 → agent 3/3, measured, not vibes");
      bullet("step evals are fast and cheap; pipeline evals catch integration bugs");
    },
  },
  {
    title: "GROW THE EVAL SET",
    subtitle: "Harvest real findings from Optimism's published audits.",
    live: true,
    render: async () => {
      nvim("flows/harvest-optimism/flow.ts", "fetch reports, one agent per report, write");
      nvim("audit/harvest/write-cases.ts", "download contracts, write cases");
      await sh(`bin/smithers flow plan harvest-optimism --data '{"reports":3}' 2>/dev/null | grep -E '^ {8}action: '`);
      write(`\n   ${C.dim}run it: bin/smithers flow start harvest-optimism --data '{"reports":3}' --wait${C.reset}\n`);
      bullet("a human reviews harvest/out/ before cases move into evals/");
    },
  },
];
