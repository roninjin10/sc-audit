# sc-audit

Build a smart contract audit pipeline with [Smithers](https://smithers.sh), eval-first.
This repo is a conference talk: a terminal slideshow whose live demos run the real pipeline.

```
contract ──▶ <Parallel> scanners ──▶ report ──▶ custom UI
             reentrancy · tx-origin · overflow
```

Each scanner runs as a cheap regex baseline (offline, free) or as an LLM agent (Claude Code).
Evals score both, so a prompt change ships only when a number proves it.

## Quickstart

Requirements: [Bun](https://bun.sh) 1.4 or later and git. Agent mode also needs the
[Claude Code](https://claude.com/claude-code) CLI, logged in.

```sh
git clone --recurse-submodules <your fork> sc-audit
cd sc-audit
bun install
bun run test                # hermetic tests, ~2 s
bin/deck                    # the talk: ▸ next, ◂ prev, r rerun, q quit
```

Cloned without `--recurse-submodules`? Run `git submodule update --init` to fetch the
`DeFiVulnLabs` contracts.

## Run the pipeline

```sh
# Audit one contract with the regex baseline
bin/smithers up audit/workflows/audit.tsx --input '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}'

# Same contract, LLM scanners
bin/smithers up audit/workflows/audit.tsx --input '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol","mode":"agent"}'

# Open the latest run as an audit report in the browser
bin/smithers ui

# Score a suite, then print the scoreboard
bin/smithers eval audit/workflows/audit.tsx --cases audit/evals/pipeline.jsonl --suite pipeline --force
bun audit/evals/scoreboard.ts pipeline
```

`bin/smithers` runs the Smithers CLI pinned in `package.json` (`smthrs` 0.35.0, the last
0.x release). Runs persist to `smithers.db`; a failed run resumes in place with
`--run-id <id> --resume true`.

The baseline evals fail on purpose: the regex flags every `.call{value:}` as reentrancy.
The talk uses that failure to motivate the agent scanner, which scores 3/3.

## Tests

| Command | What runs | Needs | Time |
| --- | --- | --- | --- |
| `bun run test` | Scanners, report, eval-case lint, harvest, dataset, and every workflow through `smthrs/testing` (`coverWorkflow`, `simulate`, `fakeAgent`) | nothing | ~2 s |
| `bun run typecheck` | `tsc` over the whole repo | nothing | ~5 s |
| `bun run test:e2e:offline` | The real CLI: `smithers up`, resume, `eval`, `graph`, the Fireworks dry run, and the report UI in headless Chromium | Chromium, below | ~20 s |
| `bun run test:e2e` | Everything above, plus real Claude runs (agent evals, agent pipeline, Optimism harvest), the full deck rehearsal, and a fresh clone of `HEAD` | Claude Code, network | ~2 min |

End-to-end tests use no mocks. Each suite runs in a temporary copy of the repo, so it never
touches your `smithers.db` or eval reports. Install the browser once:

```sh
bunx playwright-core install chromium-headless-shell
```

Before giving the talk, run `bin/deck --check`. It renders every slide, runs every live
demo headlessly, checks that each eval scores what its slide says, and exits non-zero
if anything differs.

## Layout

| Path | What |
| --- | --- |
| `audit/workflows/` | `audit.tsx` (full pipeline), `scan-reentrancy.tsx` (one step, for fast step evals). |
| `audit/scanners/` | One file per vulnerability kind: LLM prompt + regex baseline. Add one to `index.ts` and it joins the `<Parallel>`. |
| `audit/lib/` | Shared schemas (the contract between steps), the scan task body, the report merge, the agent. |
| `audit/evals/` | JSONL eval suites and `scoreboard.ts`. See [`audit/evals/README.md`](audit/evals/README.md). |
| `audit/harvest/` | `optimism.tsx`: an agent turns Optimism's published audit findings into runnable eval cases. |
| `audit/fireworks/` | Eval cases → Fireworks SFT dataset → `firectl` fine-tune. |
| `audit/ui/` | Custom Smithers UI that renders a run as an audit report. |
| `deck/` | The slideshow, itself a Smithers workflow. `slides/` holds one file per act. |
| `test/`, `e2e/` | Hermetic tests and real end-to-end tests. |
| `DeFiVulnLabs/` | Submodule: vulnerable contracts used as eval inputs. |
| `.smithers/` | Gateway discovery shims pointing at `audit/`. |

## Optional: harvest and fine-tune

```sh
# Needs Claude Code and network. Writes cases + contracts to audit/harvest/out/
bin/smithers up audit/harvest/optimism.tsx --allow-network

# Needs firectl, signed in with `firectl signin`. --dry-run prints the firectl calls instead.
audit/fireworks/train.sh --dry-run
```

To score a different model, change `audit/lib/agent.ts` and rerun the evals.
