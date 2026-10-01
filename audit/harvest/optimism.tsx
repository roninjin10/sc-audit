/** @jsxImportSource smthrs */
// Grow the eval set from real audits. One agent reads Optimism's published
// security reviews and turns each confirmed finding into an eval case.
//   bin/smithers up audit/harvest/optimism.tsx --allow-network
import { createSmithers } from "smthrs";
import { z } from "zod/v4";
import { auditor } from "../lib/agent";
import { writeCases } from "./write-cases";

const harvested = z.object({
  cases: z.array(z.object({
    id: z.string(),
    kind: z.string(),
    source: z.string(), // URL of the report that confirmed the finding
    file: z.string(), // path in ethereum-optimism/optimism at the audited commit
    summary: z.string(),
  })),
});

const { Workflow, Task, Sequence, smithers, outputs } = createSmithers({
  harvest: harvested,
  written: z.object({ path: z.string(), count: z.number() }),
});

export default smithers((ctx) => (
  <Workflow name="harvest-optimism">
    <Sequence>
      <Task id="harvest" output={outputs.harvest} agent={auditor}>
        {`Open https://github.com/ethereum-optimism/optimism/tree/develop/docs/security-reviews.
Read up to 3 audit reports. For each finding rated medium or higher, return one case:
the vulnerability kind (reentrancy, access-control, overflow, ...), the report URL,
the Solidity file it was found in, and a one-line summary. Return at most 10 cases.`}
      </Task>
      <Task id="write" output={outputs.written}>
        {() => writeCases(ctx.outputMaybe(outputs.harvest, { nodeId: "harvest" })!.cases)}
      </Task>
    </Sequence>
  </Workflow>
));
