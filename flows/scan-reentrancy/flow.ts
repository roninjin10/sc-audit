// One step on its own: the reentrancy scanner. Eval it in isolation so a
// prompt change is scored against reentrancy cases only, in seconds.
//   bin/smithers flow start scan-reentrancy --data '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}' --wait
import * as AgentAction from "@smthrs/agent/AgentAction";
import { Flow } from "@smthrs/flow";
import { Node } from "@smthrs/plan";
import { Schema } from "effect";
import { ScanResult } from "../../audit/lib/schema.ts";
import { AgentScan, layer, Read, Scan } from "../audit/flow.ts";

export { layer };

export default Flow.make("scan-reentrancy", {
  description: "Runs only the reentrancy scanner over one Solidity file.",
  capabilities: [],
  effects: { reads: [], writes: [], mode: "expected", onConflict: "serialize", tier: "sealed" },
  payload: { file: Schema.String, mode: Schema.optional(Schema.Literals(["baseline", "agent"])) },
  success: ScanResult,
  error: AgentAction.AgentFailure,
  body: ({ file, mode }) =>
    Node.succeed(mode ?? "baseline").pipe(
      Node.branch({
        if: (m) => m === "agent",
        then: () => Read.call({ file }).pipe(Node.bindPlanned((source) => AgentScan.call({ kind: "reentrancy", source }))),
        else: () => Scan.call({ kind: "reentrancy", file }),
      }),
    ),
});
