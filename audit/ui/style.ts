export const STYLE = `
:root { --bg:#fbfaf7; --fg:#1c1c1c; --muted:#6b6b6b; --line:#e4e1da;
  --critical:#b42318; --high:#a94208; --medium:#805d00; --low:#305f93; --badge:#fff; }
@media (prefers-color-scheme: dark) { :root { --bg:#141414; --fg:#eee; --muted:#adaeaf; --line:#353535;
  --critical:#ff918a; --high:#ffb579; --medium:#f2d066; --low:#94c8ff; --badge:#141414; } }
body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 Georgia, serif; }
.report { max-width:760px; margin:0 auto; padding:clamp(24px,6vw,48px) 16px; overflow-wrap:anywhere; }
.eyebrow { font:600 12px/1 system-ui; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
h1 { font-size:clamp(24px,5vw,34px); line-height:1.2; margin:12px 0; letter-spacing:-.02em; }
.meta, .loc { font:13px ui-monospace, monospace; color:var(--muted); }
.summary { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:1px; padding:1px; background:var(--line); margin:32px 0; }
.count { padding:16px 8px; text-align:center; background:var(--bg); font-family:system-ui; font-variant-numeric:tabular-nums; }
.count b { display:block; font-size:28px; }
.critical { --severity:var(--critical); } .high { --severity:var(--high); }
.medium { --severity:var(--medium); } .low { --severity:var(--low); }
.count b { color:var(--severity); }
.count span { font-size:12px; text-transform:uppercase; color:var(--muted); }
.finding { border-top:1px solid var(--line); padding:24px 0; }
.finding h2 { font-size:20px; margin:8px 0 4px; }
.sev { font:700 11px system-ui; text-transform:uppercase; letter-spacing:.08em; color:var(--badge); background:var(--severity); padding:4px 8px; border-radius:4px; }
.loc { margin:4px 0 12px; }
.finding p:last-child { margin:0; }
@media (max-width:420px) {
  .summary { grid-template-columns:repeat(2,1fr); margin:24px 0; }
  .count { padding:12px; }
}
@media print {
  .report { padding:0; }
  .finding, .summary { break-inside:avoid; }
  .sev { background:none; color:inherit; border:1px solid currentColor; }
}
.error { color:var(--critical); font-family:ui-monospace, monospace; }
.clean { color:var(--muted); padding:24px 0; }
`;
