/** @jsxImportSource react */
// The audit report as a self-contained HTML page, rendered from a run's report.
// Smithers 1.x has no workflow-owned UI host, so bin/report renders this file
// with the same React components to a static page and opens it.
import { renderToStaticMarkup } from "react-dom/server";
import type { Report } from "../lib/schema.ts";
import { Findings } from "./findings.tsx";
import { STYLE } from "./style.ts";

export function renderReport(report: Report, runId: string) {
  const page = (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Audit report · ${report.file}`}</title>
        <style>{STYLE}</style>
      </head>
      <body>
        <main className="report">
          <header>
            <p className="eyebrow">Security review · Smithers audit pipeline</p>
            <h1>{report.file}</h1>
            <p className="meta">{`run ${runId}`}</p>
          </header>
          <Findings findings={[...report.findings]} />
        </main>
      </body>
    </html>
  );
  return `<!doctype html>${renderToStaticMarkup(page)}`;
}
