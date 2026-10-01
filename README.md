# sc-audit: a Smithers talk

Build a smart contract audit pipeline with Smithers, eval-first.

    bin/deck          # the talk (a Smithers workflow). ▸ next, ◂ prev, r rerun, q quit
    bin/deck 8        # start at slide 9 (0-based)

| Path | What |
| --- | --- |
| `smithers/` | Smithers pinned at `v0.35.0`, the last 0.x release. `bin/smithers` runs its CLI. |
| `DeFiVulnLabs/` | Vulnerable contracts used as eval inputs. |
| `audit/workflows/` | `audit.tsx` (full pipeline), `scan-reentrancy.tsx` (one step). |
| `audit/scanners/` | One file per vulnerability kind: LLM prompt + regex baseline. |
| `audit/evals/` | JSONL eval cases, `scoreboard.ts`, TODO for more cases. |
| `audit/harvest/` | `optimism.tsx`: agent turns Optimism audit findings into eval cases. |
| `audit/fireworks/` | Eval cases → Fireworks SFT dataset → `firectl` fine-tune. |
| `audit/ui/` | Custom Smithers UI that renders a run as an audit report. |
| `deck/` | The slideshow. `slides/` holds one file per act. |
| `.smithers/` | Gateway discovery shims pointing at `audit/`. |
