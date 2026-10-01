/** @jsxImportSource react */
// Custom Smithers UI: renders the `report` task output as an audit report.
// Declared in workflows/audit.tsx with <UI entry="../ui/report.tsx" />.
//   bin/smithers ui <runId>
import { createGatewayReactRoot, runIdFromUrl, useRow } from "smthrs/gateway-react";
import type { Report } from "../lib/schema";
import { Findings } from "./findings";
import { reportOf } from "./report-row";
import { STYLE } from "./style";

const runId = runIdFromUrl();

function App() {
  const { data, error } = useRow<Report>({ runId, nodeId: "report", iteration: 0 });
  const row = reportOf(data);
  return (
    <main className="report">
      <style>{STYLE}</style>
      <header>
        <p className="eyebrow">Security review · Smithers audit pipeline</p>
        <h1>{row?.file ?? "Waiting for the report task…"}</h1>
        <p className="meta">{runId ? `run ${runId}` : "no runId in the URL"}</p>
      </header>
      {error ? <p className="error">{error.message}</p>
        : row ? <Findings findings={row.findings} />
        : <p>Pending.</p>}
    </main>
  );
}

createGatewayReactRoot(<App />);
