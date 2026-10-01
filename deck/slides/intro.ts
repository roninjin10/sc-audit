// Act I–III of the technical deck, condensed. Source narrative:
// ~/gtm/docs/positioning/technical-deck.md and smithers/.smithers/workflows/demo.tsx
import { C, box, bullet, write } from "../lib/tty";
import type { Slide } from "../lib/types";

export const INTRO: Slide[] = [
  {
    title: "SMITHERS",
    subtitle: "durable AI workflow orchestration as a JSX runtime",
    render: () => {
      write(`${C.cyan}
   ███████╗███╗   ███╗██╗████████╗██╗  ██╗███████╗██████╗ ███████╗
   ██╔════╝████╗ ████║██║╚══██╔══╝██║  ██║██╔════╝██╔══██╗██╔════╝
   ███████╗██╔████╔██║██║   ██║   ███████║█████╗  ██████╔╝███████╗
   ╚════██║██║╚██╔╝██║██║   ██║   ██╔══██║██╔══╝  ██╔══██╗╚════██║
   ███████║██║ ╚═╝ ██║██║   ██║   ██║  ██║███████╗██║  ██║███████║
   ╚══════╝╚═╝     ╚═╝╚═╝   ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚══════╝${C.reset}\n`);
      write(`\n   ${C.dim}Today: build a smart contract audit pipeline, eval-first.${C.reset}\n`);
    },
  },
  {
    title: "THE TREADMILL",
    subtitle: "Every six months the right way to build an agent changes.",
    render: () => {
      write(`   2023  chains → ReAct\n   2024  tools → plan-and-execute\n   2025  crews → swarms → background agents\n   2026  ?\n\n`);
      write(`   ${C.yellow}If your infra is coupled to the topology, you rebuild every time.${C.reset}\n`);
    },
  },
  {
    title: "BACKGROUND AGENTS ARE DIFFERENT",
    subtitle: "An audit runs for hours. Nobody is watching.",
    render: () => {
      bullet("a crash mid-audit must not lose the scanners that finished");
      bullet("a human signs off before a finding ships to the client");
      bullet("you need to know which step got worse when you changed a prompt");
      write(`\n   ${C.dim}A queue + a database is 60% of an orchestrator, badly.${C.reset}\n`);
    },
  },
  {
    title: "THE PRIMITIVES",
    subtitle: "Render → execute → persist → re-render. That is the whole model.",
    render: () =>
      box("", [
        `${C.cyan}<Task>${C.reset}       durable step, output decoded by a Zod schema`,
        `${C.cyan}<Sequence>${C.reset}   run children in order`,
        `${C.cyan}<Parallel>${C.reset}   run children at once`,
        `${C.cyan}<Loop>${C.reset}       repeat until a condition holds`,
        `${C.cyan}<Approval>${C.reset}   durably suspend until a human answers`,
        `${C.cyan}<UI>${C.reset}         ship a custom front end with the workflow`,
        "",
        `${C.dim}Every output schema is a SQLite table. Crash anywhere, resume.${C.reset}`,
      ]),
  },
];
