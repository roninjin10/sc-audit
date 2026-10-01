export const C = {
  reset: "\x1b[0m", bold: "\x1b[1m", dim: "\x1b[2m", red: "\x1b[31m", green: "\x1b[32m",
  yellow: "\x1b[33m", blue: "\x1b[34m", magenta: "\x1b[35m", cyan: "\x1b[36m", grey: "\x1b[90m",
};

export const W = 78;
export const write = (s: string) => process.stdout.write(s);
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(1, ms)));
const visibleLen = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "").length;

export function box(title: string, lines: string[], color = C.cyan, width = 76) {
  write(`${color}┌${"─".repeat(width)}┐${C.reset}\n`);
  if (title) {
    write(`${color}│${C.reset} ${C.bold}${title}${C.reset}${" ".repeat(Math.max(0, width - title.length - 2))} ${color}│${C.reset}\n`);
    write(`${color}├${"─".repeat(width)}┤${C.reset}\n`);
  }
  for (const line of lines) {
    const pad = Math.max(0, width - visibleLen(line) - 2);
    write(`${color}│${C.reset} ${line}${" ".repeat(pad)} ${color}│${C.reset}\n`);
  }
  write(`${color}└${"─".repeat(width)}┘${C.reset}\n`);
}

// "Go look at this in nvim" callout.
export function nvim(path: string, note = "") {
  write(`\n  ${C.magenta}${C.bold}nvim ${path}${C.reset}${note ? `  ${C.dim}${note}${C.reset}` : ""}\n`);
}

export const bullet = (s: string) => write(`   ${C.green}▸${C.reset} ${s}\n`);
