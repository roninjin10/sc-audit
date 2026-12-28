# sc-audit

Build a smart contract audit pipeline with [Smithers](https://smithers.sh), eval-first.
This repo is a conference talk: a terminal slideshow whose live demos run the real pipeline.

```
contract ──▶ Node.all scanners ──▶ report ──▶ HTML report
             reentrancy · tx-origin · overflow
```

Each scanner runs as a cheap regex baseline (offline, free) or as an LLM agent (Claude Code).
Evals score both, so a prompt change ships only when a number proves it.

This version runs on **Smithers 1.x**, which is not on npm yet: you build it from source.
The talk as given, on the published Smithers 0.35.0 (`bun install` and go), is tagged
`smithers-0.35`: `git checkout smithers-0.35`.

## Quickstart

Requirements: [Bun](https://bun.sh) 1.4 or later, Node.js 26.4 or later, git,
[jj](https://jj-vcs.github.io) on `PATH`, and a Smithers 1.x checkout (below). Agent mode also needs the
[Claude Code](https://claude.com/claude-code) CLI, logged in.

Build Smithers once, following its
[installation guide](https://github.com/smithersai/smithers/blob/main/apps/site/docs/installation.mdx)
(it needs pnpm 11.25 and the Rust toolchain). Any commit at or after `9ebe8a9` works:

```sh
git clone https://github.com/smithersai/smithers.git ~/smithers
cd ~/smithers
pnpm install
cargo build --locked --release -p smithers-ffi --bin smithers-jj-export
```

Then this repo:

```sh
git clone --recurse-submodules <your fork> sc-audit
cd sc-audit
bun install                 # links ~/smithers into node_modules; SMITHERS_HOME=<path> for another
bun run test                # hermetic tests, ~1 s
bin/deck                    # the talk: ▸ next, ◂ prev, r rerun, q quit
```

Cloned without `--recurse-submodules`? Run `git submodule update --init` to fetch the
`DeFiVulnLabs` contracts.

## Run the pipeline

```sh
# Audit one contract with the regex baseline
bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}' --wait

# Same contract, LLM scanners on your Claude Code
bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol","mode":"agent"}' --wait

# Open the newest audit run as an HTML report
bin/report

# Score a suite, then print the scoreboard for that run (run ids are single-use)
id=pipeline-$(date +%s); bin/smithers eval run pipeline --run-id $id && bun evals/scoreboard.ts $id
```

`bin/smithers` runs the `smthrs` CLI from the checkout `bun install` linked. Runs persist to
`.flows/`; `bin/smithers runs list` and `bin/smithers runs show <runId>` inspect them.

The baseline evals fail on purpose: the regex flags every `.call{value:}` as reentrancy.
The talk uses that failure to motivate the agent scanner, which scores 3/3.

## Tests

| Command | What runs | Needs | Time |
| --- | --- | --- | --- |
| `bun run test` | Scanners, report, eval-case lint, harvest writer, dataset, report page, every flow's plan, and the audit and scan flows executed on the in-memory engine, agent steps against a scripted model | Smithers checkout | ~1 s |
| `bun run typecheck` | `tsc` over the whole repo | Smithers checkout | ~10 s |
| `bun run test:e2e:offline` | The real CLI: `flow start`, `eval run`, `flow plan`, `bin/report`, the Fireworks dry run, and the report page in headless Chromium | Chromium, below | ~2 min |
| `bun run test:e2e` | Everything above, plus real Claude runs (agent eval, agent pipeline, Optimism harvest), the full deck rehearsal, and a fresh clone of `HEAD` | Claude Code, network | ~5 min |

End-to-end tests use no mocks. Each suite runs in a temporary copy of the repo, so it never
touches your `.flows/`. Install the browser once:

```sh
bunx playwright-core install chromium-headless-shell
```

Before giving the talk, run `bin/deck --check`. It renders every slide, runs every live
demo headlessly, checks that each eval scores what its slide says, and exits non-zero
if anything differs.

## Layout

| Path | What |
| --- | --- |
| `flows/` | One Smithers flow per directory: `audit` (full pipeline), `scan-reentrancy` (one step), `harvest-optimism`, `deck`. |
| `evals/` | Eval suites (`*.eval.ts`), their JSONL cases, and `scoreboard.ts`. See [`evals/README.md`](evals/README.md). |
| `audit/scanners/` | One file per vulnerability kind: LLM prompt + regex baseline. Add one to `index.ts` and it joins the `Node.all`. |
| `audit/lib/` | Shared schemas (the contract between steps), the report merge, the agent seat and prompt, flow runners. |
| `audit/harvest/` | Fetch Optimism's audit reports; turn harvested findings into runnable cases. |
| `audit/fireworks/` | Eval cases → Fireworks SFT dataset → `firectl` fine-tune. |
| `audit/ui/` | Renders a run's report as a self-contained HTML page (`bin/report`). |
| `deck/` | The slideshow. `slides/` holds one file per act. |
| `test/`, `e2e/` | Hermetic tests and real end-to-end tests. |
| `DeFiVulnLabs/` | Submodule: vulnerable contracts used as eval inputs. |

## Optional: harvest and fine-tune

```sh
# Needs Claude Code and network. Writes cases + contracts to audit/harvest/out/
bin/smithers flow start harvest-optimism --data '{"reports":3}' --wait
bin/smithers eval run harvested     # most fail until a scanner exists for their kind

# Needs firectl, signed in with `firectl signin`. --dry-run prints the firectl calls instead.
audit/fireworks/train.sh --dry-run
```

To score a different model, change `SEAT` in `audit/lib/agent.ts` and rerun the evals.

## Terminal formatting benchmark

Run `bun run bench` to time the deck's box formatter using four and twenty
synthetic colored rows. It checks alignment and text, then captures output
in memory. Each JSON line reports nine warm batches and the median in
microseconds per box. Compare runs on the same machine and Bun version.
This runs only the formatter and excludes terminal I/O.
