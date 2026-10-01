# Evals

Eval-driven development: write the case first, watch it fail, then fix the
scanner or the prompt until it passes.

| File | Evaluates | Workflow |
| --- | --- | --- |
| `pipeline.jsonl` | the whole audit, one expected verdict per contract | `workflows/audit.tsx` |
| `reentrancy.jsonl` | one step: the reentrancy scanner, regex baseline | `workflows/scan-reentrancy.tsx` |
| `reentrancy.agent.jsonl` | the same cases with `"mode":"agent"`: the LLM scanner | `workflows/scan-reentrancy.tsx` |

Each case pins the exact `verdict`, so a false positive fails as loudly as a miss.
`bun run test` lints every case: the contract exists, and the verdict is sorted and
uses only kinds a scanner can report.

Run:

    bin/smithers eval audit/workflows/audit.tsx --cases audit/evals/pipeline.jsonl --suite pipeline --force
    bin/smithers eval audit/workflows/scan-reentrancy.tsx --cases audit/evals/reentrancy.jsonl --suite reentrancy --force
    bin/smithers eval audit/workflows/scan-reentrancy.tsx --cases audit/evals/reentrancy.agent.jsonl --suite reentrancy-agent --force -j 3
    bun audit/evals/scoreboard.ts <suite>

`smithers eval` exits 1 when a case fails and writes `.smithers/evals/<suite>.json`.

TODO: 3 cases per suite is a demo. Add more:
- one case per contract in `DeFiVulnLabs/src/test/` (50+ files)
- cases harvested from real audits: `harvest/optimism.tsx` writes runnable cases and
  their contracts to `harvest/out/`. Score them with
  `bin/smithers eval audit/workflows/audit.tsx --cases audit/harvest/out/optimism.jsonl --suite optimism --force`;
  most fail until a scanner exists for their kind. Review a case before moving it here.
- negatives (fixed contracts) for every kind, so precision is measured too
