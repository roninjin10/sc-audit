// The whole audit, one expected verdict per contract, regex baseline.
import { readCases, suiteOf } from "./suite.ts";

export default suiteOf({ name: "pipeline", flow: "audit", cases: readCases("evals/pipeline.jsonl") });
