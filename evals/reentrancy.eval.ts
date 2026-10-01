// One step: the reentrancy scanner alone, regex baseline.
import { readCases, suiteOf } from "./suite.ts";

export default suiteOf({ name: "reentrancy", flow: "scan-reentrancy", cases: readCases("evals/reentrancy.jsonl") });
