/** @jsxImportSource smthrs */
// One step on its own: the reentrancy scanner. Eval it in isolation so a
// prompt change is scored against reentrancy cases only, in seconds.
import { createSmithers } from "smthrs";
import { auditor } from "../lib/agent";
import { scanBody } from "../lib/scan-task";
import { auditInput, scanResult } from "../lib/schema";
import { reentrancy } from "../scanners";

const { Workflow, Task, smithers, outputs } = createSmithers({ input: auditInput, scan: scanResult });

export default smithers((ctx) => (
  <Workflow name="scan-reentrancy">
    <Task id="scan" output={outputs.scan} agent={ctx.input.mode === "agent" ? auditor : undefined}>
      {scanBody(reentrancy, ctx.input)}
    </Task>
  </Workflow>
));
