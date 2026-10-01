# Evals

Eval-driven development: write the case first, watch it fail, then fix the
scanner or the prompt until it passes.

| Suite | Cases | Evaluates | Flow |
| --- | --- | --- | --- |
| `pipeline` | `pipeline.jsonl` | the whole audit, one expected verdict per contract | `audit` |
| `reentrancy` | `reentrancy.jsonl` | one step: the reentrancy scanner, regex baseline | `scan-reentrancy` |
| `reentrancy-agent` | `reentrancy.jsonl` | the same cases, scanned by the LLM agent | `scan-reentrancy` |
| `harvested` | `../audit/harvest/out/optimism.jsonl` | cases the Optimism harvest wrote | `audit` |

A case pins the exact output field it checks (`{"verdict": "..."}` or `{"found": ...}`),
so a false positive fails as loudly as a miss. `bun run test` lints every case: the
contract exists, and a verdict is sorted and uses only kinds a scanner can report.

`suite.ts` holds what the suites share: it runs baseline cases in-process on the
in-memory engine, in milliseconds, and agent cases as real, durable runs through the
CLI, because agent steps need the CLI's Claude Code seat.

Run:

    bin/smithers eval run pipeline --run-id pipeline-$(date +%s)
    bin/smithers eval run reentrancy --run-id reentrancy-$(date +%s)
    bin/smithers eval run reentrancy-agent --run-id reentrancy-agent-$(date +%s)
    bun evals/scoreboard.ts <run-id> [--expect <passes>]

A run id is single-use: `smthrs eval run` refuses to overwrite a saved run.

`smthrs eval run` exits 0 when cases fail and saves `.flows/evals/runs/<run-id>.json`.
The scoreboard exits 1 when a case did not finish, or with `--expect` when the score differs.

TODO: 3 cases per suite is a demo. Add more:
- one case per contract in `DeFiVulnLabs/src/test/` (50+ files)
- cases harvested from real audits: the `harvest-optimism` flow writes runnable cases and
  their contracts to `audit/harvest/out/`. Score them with `bin/smithers eval run harvested`;
  most fail until a scanner exists for their kind. Review a case before moving it here.
- negatives (fixed contracts) for every kind, so precision is measured too
