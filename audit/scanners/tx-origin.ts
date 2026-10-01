import { lineOf, type Scanner } from "./scanner.ts";

export const txOrigin: Scanner = {
  kind: "tx-origin",
  prompt: "Find authorization that uses tx.origin instead of msg.sender. Report the line.",
  baseline: (src) => {
    const line = lineOf(src, /require\s*\(\s*tx\.origin\s*==/);
    if (!line) return [];
    return [{
      kind: "tx-origin", severity: "high", line,
      title: "tx.origin used for auth",
      why: "A phishing contract the owner calls passes the check.",
    }];
  },
};
