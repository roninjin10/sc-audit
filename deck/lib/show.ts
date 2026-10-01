import { startKeyboard } from "./keys";
import { C, W, sleep, write } from "./tty";
import type { Slide } from "./types";

function header(s: Slide, n: number, total: number) {
  write("\x1b[2J\x1b[H\x1b[?25l");
  const left = "smithers · smart contract audits";
  write(`${C.dim}${left}${" ".repeat(W - left.length - `${n}/${total}`.length)}${n}/${total}${C.reset}\n`);
  write(`${C.grey}${"─".repeat(W)}${C.reset}\n\n  ${C.bold}${C.yellow}${s.title}${C.reset}\n`);
  if (s.subtitle) write(`  ${C.dim}${s.subtitle}${C.reset}\n`);
  write("\n");
}

function footer(live: boolean) {
  write(`\n${C.grey}${"─".repeat(W)}${C.reset}\n`);
  write(`${C.dim}◂ prev   ▸ next   r rerun${live ? " live demo" : ""}   q quit${C.reset}\n`);
}

// Keyboard-driven loop. Nav is ignored while a live slide is running.
export async function runSlideshow(slides: Slide[], startAt: number) {
  let idx = Math.max(0, Math.min(startAt, slides.length - 1));
  let pending: "next" | "prev" | "replay" | null = null;
  let quit = false;
  let busy = false;
  const stop = startKeyboard((k) => {
    if (k === "quit") quit = true;
    else if (!busy) pending = k;
  });
  try {
    let dirty = true;
    while (!quit) {
      if (dirty) {
        const s = slides[idx];
        header(s, idx + 1, slides.length);
        busy = true;
        await s.render();
        busy = false;
        footer(!!s.live);
        dirty = false;
      }
      while (!pending && !quit) await sleep(50);
      const nav = pending;
      pending = null;
      if (nav === "next" && idx < slides.length - 1) { idx++; dirty = true; }
      else if (nav === "prev" && idx > 0) { idx--; dirty = true; }
      else if (nav === "replay") dirty = true;
    }
  } finally {
    stop();
    write("\x1b[?25h\n");
  }
}
