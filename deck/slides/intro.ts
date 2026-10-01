// Why Smithers, condensed from the Smithers technical deck.
import { C, box, bullet, write } from "../lib/tty.ts";
import type { Slide } from "../lib/types.ts";

export const INTRO: Slide[] = [
  {
    title: "SMITHERS",
    subtitle: "durable, typed flows for AI agents",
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
    subtitle: "Plan → approve → run. Every step is journaled.",
    render: () =>
      box("", [
        `${C.cyan}Action.make${C.reset}       a typed step: Effect Schema in, Effect Schema out`,
        `${C.cyan}AgentAction${C.reset}       a step a model answers, validated against its schema`,
        `${C.cyan}Flow.make${C.reset}         a typed program over actions, in flows/<id>/flow.ts`,
        `${C.cyan}Node.all${C.reset}          run children at once`,
        `${C.cyan}Node.bindPlanned${C.reset}  feed one step's result into the next`,
        `${C.cyan}smthrs eval${C.reset}       score a suite of cases against the flow`,
        "",
        `${C.dim}Every step's result is journaled. Crash anywhere, resume.${C.reset}`,
      ]),
  },
];
