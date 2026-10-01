/** @jsxImportSource smthrs */
// The whole audit pipeline: every scanner in parallel, then one report.
//   bin/smithers up audit/workflows/audit.tsx --input '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}'
import { createSmithers, UI } from "smthrs";
import { auditor } from "../lib/agent";
import { buildReport } from "../lib/report";
import { scanBody } from "../lib/scan-task";
import { auditInput, report, scanResult } from "../lib/schema";
import { SCANNERS } from "../scanners";

const { Workflow, Task, Parallel, Sequence, smithers, outputs } = createSmithers({
  input: auditInput,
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
            {scanBody(s, ctx.input)}
          </Task>
        ))}
      </Parallel>
      <Task id="report" output={outputs.report}>
        {() => buildReport(ctx.input.file, ctx.outputs.scan)}
      </Task>
    </Sequence>
  </Workflow>
));
