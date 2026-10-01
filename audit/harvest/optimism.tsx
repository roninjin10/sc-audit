/** @jsxImportSource smthrs */
// Grow the eval set from real audits. One agent reads Optimism's published
// security reviews and turns each confirmed finding into an eval case.
//   bin/smithers up audit/harvest/optimism.tsx --allow-network
import { createSmithers } from "smthrs";
import { z } from "zod/v4";
import { auditor } from "../lib/agent";
import { SCANNERS } from "../scanners";
import { writeCases } from "./write-cases";

const harvested = z.object({
  cases: z.array(z.object({
    kind: z.string(),
    source: z.string(), // URL of the report that confirmed the finding
    url: z.string(), // raw.githubusercontent.com URL of the audited file, pinned to a commit
    summary: z.string(),
  })),
});

const { Workflow, Task, Sequence, smithers, outputs } = createSmithers({
  harvest: harvested,
  written: z.object({ path: z.string(), count: z.number(), skipped: z.array(z.string()) }),
});

const KINDS = SCANNERS.map((s) => s.kind).join(", ");

export default smithers((ctx) => (
  <Workflow name="harvest-optimism">
    <Sequence>
      <Task id="harvest" output={outputs.harvest} agent={auditor}>
        {`Open https://github.com/ethereum-optimism/optimism/tree/develop/docs/security-reviews.
Read up to 3 audit reports. For each finding rated medium or higher, return one case:
- kind: the vulnerability kind. Use ${KINDS} when they apply, else a short kebab-case name
- source: the report URL
- url: the raw.githubusercontent.com URL of the Solidity file the finding is in, at the
  commit the report audited (https://raw.githubusercontent.com/ethereum-optimism/optimism/<sha>/<path>)
- summary: one line
Only return findings whose file and audited commit the report names. Return at most 10 cases.`}
      </Task>
      <Task id="write" output={outputs.written}>
        {() => writeCases(ctx.outputMaybe(outputs.harvest, { nodeId: "harvest" })!.cases)}
      </Task>
    </Sequence>
  </Workflow>
));
