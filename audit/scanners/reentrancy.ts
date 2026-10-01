import { lineOf, type Scanner } from "./scanner.ts";

export const reentrancy: Scanner = {
  kind: "reentrancy",
  prompt:
    "Find reentrancy: an external call (call, transfer hook, ERC777/ERC721 callback) " +
    "that runs before the contract updates its own state. Report the line of the external call.",
  baseline: (src) => {
    const callLine = lineOf(src, /\.call\{value:|\.call\.value\(|tokensReceived|onERC721Received/);
    if (!callLine) return [];
    return [{
      kind: "reentrancy", severity: "critical", line: callLine,
      title: "External call before state update",
      why: "An attacker contract re-enters before balances are zeroed.",
    }];
  },
};
