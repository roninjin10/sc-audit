/** @jsxImportSource react */
type F = { kind: string; severity: string; line: number; title: string; why: string };

const ORDER = ["critical", "high", "medium", "low"];

export function Findings({ findings }: { findings: F[] }) {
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
