export type Key = "next" | "prev" | "replay" | "quit";

export function startKeyboard(onKey: (k: Key) => void): () => void {
  const stdin = process.stdin;
  if (!stdin.isTTY) return () => {};
  stdin.setRawMode?.(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  const handler = (c: string) => {
    if (["\x1b[C", "\x1b[B", " ", "\r", "\n", "j", "l"].includes(c)) onKey("next");
    else if (["\x1b[D", "\x1b[A", "h", "k"].includes(c)) onKey("prev");
    else if (c === "r") onKey("replay");
    else if (c === "q" || c === "\x1b" || c === "\x03") onKey("quit");
  };
  stdin.on("data", handler);
  return () => {
    stdin.off("data", handler);
    try { stdin.setRawMode?.(false); } catch {}
    stdin.pause();
  };
}
