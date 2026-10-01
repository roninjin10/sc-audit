/** @jsxImportSource react */
import type { Finding } from "../lib/schema.ts";

const ORDER: Finding["severity"][] = ["critical", "high", "medium", "low"];

export function Findings({ findings }: { findings: Finding[] }) {
  const sorted = [...findings].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity));
  return (
    <section>
      <div className="summary">
        {ORDER.map((s) => (
          <div key={s} className={`count ${s}`}>
            <b>{findings.filter((f) => f.severity === s).length}</b>
            <span>{s}</span>
          </div>
        ))}
      </div>
      {sorted.length === 0 && <p className="clean">No findings.</p>}
      {sorted.map((f, i) => (
        <article key={i} className="finding">
          <span className={`sev ${f.severity}`}>{f.severity}</span>
          <h2>{`SC-${String(i + 1).padStart(2, "0")} ${f.title}`}</h2>
          <p className="loc">{`${f.kind} · line ${f.line}`}</p>
          <p>{f.why}</p>
        </article>
      ))}
    </section>
  );
}
