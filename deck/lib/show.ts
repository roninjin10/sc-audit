import { startKeyboard } from "./keys.ts";
import { shellLog } from "./run.ts";
import { C, W, sleep, write } from "./tty.ts";
import type { Slide } from "./types.ts";

function header(s: Slide, n: number, total: number, clear = true) {
  if (clear) write("\x1b[2J\x1b[H\x1b[?25l");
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
  if (!process.stdin.isTTY) {
    throw new Error("The deck needs an interactive terminal. Use `bin/deck --check` to rehearse it headlessly.");
  }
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

// Render every slide in order without a keyboard, live demos included, and
// return one line per slide that threw or ran a failing command.
export async function rehearse(slides: Slide[], startAt = 0) {
  if (startAt >= slides.length) throw new Error(`No slide ${startAt}: the last slide is ${slides.length - 1}.`);
  process.env.SMITHERS_NO_BROWSER = "1";
  const failures: string[] = [];
  for (let i = startAt; i < slides.length; i++) {
    const s = slides[i];
    header(s, i + 1, slides.length, false);
    const ran = shellLog.length;
    try {
      await s.render();
    } catch (e) {
      failures.push(`slide ${i} ${s.title}: ${(e as Error).message}`);
    }
    for (const r of shellLog.slice(ran)) {
      if (r.code !== 0) failures.push(`slide ${i} ${s.title}: exit ${r.code}: ${r.cmd}`);
    }
  }
  write(failures.length ? `\n${C.red}${failures.join("\n")}${C.reset}\n` : `\n${C.green}All ${slides.length - startAt} slides rendered.${C.reset}\n`);
  return failures;
}
