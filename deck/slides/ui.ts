import { sh } from "../lib/run";
import { C, bullet, nvim, write } from "../lib/tty";
import type { Slide } from "../lib/types";

export const UI: Slide[] = [
  {
    title: "A CUSTOM UI",
    subtitle: "The workflow ships its own front end.",
    render: () => {
      write(`   ${C.cyan}<UI entry="../ui/report.tsx" title="Audit report" />${C.reset}\n`);
      nvim("audit/ui/report.tsx", "useGatewayNodeOutput → the report row");
      nvim("audit/ui/findings.tsx", "severity summary + numbered findings");
      bullet("the Gateway bundles the TSX and serves it next to the run");
    },
  },
  {
    title: "OPEN THE REPORT",
    subtitle: "Live: smithers ui <runId> opens the browser.",
    live: true,
    render: async () => {
      await sh(
        `bin/smithers up audit/workflows/audit.tsx --run-id report-demo-$(date +%s) ` +
          `--input '{"file":"DeFiVulnLabs/src/test/txorigin.sol"}' >/dev/null 2>&1; ` +
          `(bin/smithers ui >/dev/null 2>&1 &) ; sleep 4; echo "opened http://127.0.0.1:7331/workflows/audit"`,
      );
    },
  },
  {
    title: "RECAP",
    subtitle: "",
    render: () => {
      write(`   1  ${C.bold}pipeline${C.reset}   workflows/audit.tsx          Parallel scanners → report
   2  ${C.bold}evals${C.reset}      evals/*.jsonl                whole pipeline + one step
   3  ${C.bold}data${C.reset}       harvest/optimism.tsx         real audits → more cases
   4  ${C.bold}train${C.reset}      fireworks/train.sh           evals → fine-tune → re-eval
   5  ${C.bold}ui${C.reset}         ui/report.tsx                the run as an audit report\n\n`);
      write(`   ${C.green}${C.bold}bunx smthrs init${C.reset}   ${C.dim}smithers.sh${C.reset}\n`);
    },
  },
];
