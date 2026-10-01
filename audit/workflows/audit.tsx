/** @jsxImportSource smthrs */
// The whole audit pipeline: every scanner in parallel, then one report.
//   bin/smithers up audit/workflows/audit.tsx --input '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}'
import { createSmithers, UI } from "smthrs";
import { z } from "zod/v4";
import { auditor } from "../lib/agent";
import { buildReport } from "../lib/report";
import { scanBody } from "../lib/scan-task";
import { report, scanResult } from "../lib/schema";
import { SCANNERS } from "../scanners";

const input = z.object({
  file: z.string(),
  mode: z.enum(["baseline", "agent"]).default("baseline"),
});

const { Workflow, Task, Parallel, Sequence, smithers, outputs } = createSmithers({
  input,
  scan: scanResult,
  report,
});

export default smithers((ctx) => (
  <Workflow name="audit">
    <UI entry="../ui/report.tsx" title="Audit report" />
    <Sequence>
      <Parallel>
        {SCANNERS.map((s) => (
          <Task
            key={s.kind}
            id={`scan-${s.kind}`}
            output={outputs.scan}
            agent={ctx.input.mode === "agent" ? auditor : undefined}
          >
            {scanBody(s, ctx.input.file, ctx.input.mode)}
          </Task>
        ))}
      </Parallel>
      <Task id="report" output={outputs.report}>
        {() => buildReport(ctx.input.file, ctx.outputs.scan)}
      </Task>
    </Sequence>
  </Workflow>
));
