// The seat every LLM scanner runs on: your logged-in Claude Code. Swap it for
// another provider:model seat, such as a Fireworks-tuned model, once that
// model beats it on the evals.
export const SEAT = "claude-code:claude-sonnet-5-5";

// What the agent is told for one scanner over one numbered contract.
export const scanPrompt = (kind: string, instructions: string, numberedSource: string) =>
  [
    `You are a smart contract auditor. ${instructions}`,
    `Only report kind "${kind}". The file may contain a fixed version of the`,
    `contract; do not report the fixed version. If there is no issue, return found=false.`,
    "",
    numberedSource,
  ].join("\n");
