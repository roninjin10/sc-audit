/** @jsxImportSource react */
// Custom Smithers UI: renders the `report` task output as an audit report.
// Declared in workflows/audit.tsx with <UI entry="../ui/report.tsx" />.
//   bin/smithers ui <runId>
import { createGatewayReactRoot, useGatewayNodeOutput } from "smthrs/gateway-react";
import { Findings } from "./findings";
import { STYLE } from "./style";

const runId = new URLSearchParams(location.search).get("runId") ?? undefined;

function App() {
  const out = useGatewayNodeOutput({ runId, nodeId: "report", iteration: 0 });
  const row: any = (out.data as any)?.row ?? out.data;
  return (
    <main className="report">
      <style>{STYLE}</style>
      <header>
        <p className="eyebrow">Security review · Smithers audit pipeline</p>
        <h1>{row?.file ?? "Waiting for the report task…"}</h1>
        <p className="meta">run {runId}</p>
      </header>
      {row ? <Findings findings={row.findings} /> : <p>Pending.</p>}
    </main>
  );
}

createGatewayReactRoot(<App />);
