import { ClaudeCodeAgent } from "smthrs";

// The model every LLM scanner uses. Swap this for a Fireworks-tuned model
// once the fine-tune in audit/fireworks/ beats it on the evals.
export const auditor = new ClaudeCodeAgent({ model: "claude-sonnet-5-5" });
