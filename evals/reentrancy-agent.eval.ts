// The same cases as reentrancy.eval.ts, scanned by the LLM agent.
import { readCases, suiteOf } from "./suite.ts";

export default suiteOf({
  name: "reentrancy-agent",
  flow: "scan-reentrancy",
  cases: readCases("evals/reentrancy.jsonl").map((c) => ({ ...c, input: { ...c.input, mode: "agent" } })),
  concurrency: 3,
});
