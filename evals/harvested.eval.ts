// Cases the Optimism harvest wrote to audit/harvest/out/. Most fail until a
// scanner exists for their kind: that is the next eval to make pass.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "../audit/lib/source.ts";
import { readCases, suiteOf } from "./suite.ts";

const FILE = "audit/harvest/out/optimism.jsonl";
if (!existsSync(resolve(ROOT, FILE))) throw new Error(`No harvested cases at ${FILE}. Run the harvest-optimism flow first.`);

export default suiteOf({ name: "harvested", flow: "audit", cases: readCases(FILE) });
