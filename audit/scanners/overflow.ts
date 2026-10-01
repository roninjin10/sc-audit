import { lineOf, type Scanner } from "./scanner.ts";

export const overflow: Scanner = {
  kind: "overflow",
  prompt: "Find integer overflow or underflow: pre-0.8 Solidity math or unchecked blocks. Report the line.",
  baseline: (src) => {
    const old = /pragma solidity\s*\^?0\.[4-7]\./.test(src);
    const line = old ? lineOf(src, /\+=|-=|\*=/) : lineOf(src, /unchecked\s*\{/);
    if (!line) return [];
    return [{
      kind: "overflow", severity: "high", line,
      title: "Unchecked arithmetic",
      why: "Balances wrap around and an attacker mints or drains value.",
    }];
  },
};
