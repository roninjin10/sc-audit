import { sh } from "../lib/run.ts";
import { C, bullet, nvim, write } from "../lib/tty.ts";
import type { Slide } from "../lib/types.ts";

export const UI: Slide[] = [
  {
    title: "THE REPORT",
    subtitle: "A finished run, rendered as an audit report.",
    render: () => {
      write(`   ${C.cyan}bin/report [runId]${C.reset}   reads the run's result, writes one HTML page\n`);
      nvim("audit/ui/report.tsx", "renderToStaticMarkup → a self-contained page");
      nvim("audit/ui/findings.tsx", "severity summary + numbered findings");
      bullet("the run's result is typed by the flow's success schema");
    },
  },
  {
    title: "OPEN THE REPORT",
    subtitle: "Live: audit a contract, then open its report.",
    live: true,
    render: async () => {
      await sh(
        `bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/txorigin.sol"}' --wait --silent >/dev/null && bin/report`,
      );
    },
  },
  {
    title: "RECAP",
    subtitle: "",
    render: () => {
      write(`   1  ${C.bold}pipeline${C.reset}   flows/audit/flow.ts          Node.all scanners → report
   2  ${C.bold}evals${C.reset}      evals/*.eval.ts              whole pipeline + one step
   3  ${C.bold}data${C.reset}       flows/harvest-optimism       real audits → more cases
   4  ${C.bold}train${C.reset}      fireworks/train.sh           evals → fine-tune → re-eval
   5  ${C.bold}report${C.reset}     bin/report [runId]           the run as an audit report\n\n`);
      write(`   ${C.green}${C.bold}github.com/smithersai/smithers${C.reset}   ${C.dim}smithers.sh${C.reset}\n`);
    },
  },
];
