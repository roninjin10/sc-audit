export const STYLE = `
:root { --bg:#fbfaf7; --fg:#1c1c1c; --muted:#6b6b6b; --line:#e4e1da;
  --critical:#b42318; --high:#c4540c; --medium:#a67c00; --low:#3b6ea8; }
@media (prefers-color-scheme: dark) { :root { --bg:#141414; --fg:#eee; --muted:#9a9a9a; --line:#2c2c2c; } }
body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 Georgia, serif; }
.report { max-width:760px; margin:0 auto; padding:48px 16px; }
.eyebrow { font:600 12px/1 system-ui; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
h1 { font-size:28px; margin:8px 0; word-break:break-all; }
.meta, .loc { font:13px ui-monospace, monospace; color:var(--muted); }
.summary { display:grid; grid-template-columns:repeat(4,1fr); border:1px solid var(--line); margin:32px 0; }
.count { padding:16px; text-align:center; border-right:1px solid var(--line); font-family:system-ui; }
.count:last-child { border-right:0; }
.count b { display:block; font-size:28px; }
.count.critical b { color:var(--critical); } .count.high b { color:var(--high); }
.count.medium b { color:var(--medium); } .count.low b { color:var(--low); }
.count span { font-size:12px; text-transform:uppercase; color:var(--muted); }
.finding { border-top:1px solid var(--line); padding:24px 0; }
.finding h2 { font-size:20px; margin:8px 0 4px; }
.sev { font:700 11px system-ui; text-transform:uppercase; letter-spacing:.08em; color:#fff; padding:3px 8px; }
.sev.critical { background:var(--critical); } .sev.high { background:var(--high); }
.sev.medium { background:var(--medium); } .sev.low { background:var(--low); }
.error { color:var(--critical); font-family:ui-monospace, monospace; }
.clean { color:var(--muted); padding:24px 0; }
`;
