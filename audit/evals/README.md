# Evals

Eval-driven development: write the case first, watch it fail, then fix the
scanner or the prompt until it passes.

| File | Evaluates | Workflow |
| --- | --- | --- |
| `pipeline.jsonl` | the whole audit, one expected verdict per contract | `workflows/audit.tsx` |
| `reentrancy.jsonl` | one step: the reentrancy scanner | `workflows/scan-reentrancy.tsx` |

Each case pins the exact `verdict`, so a false positive fails as loudly as a miss.

TODO: 3 cases per suite is a demo. Add more:
- one case per contract in `DeFiVulnLabs/src/test/` (50+ files)
- cases harvested from real audits: `harvest/optimism.tsx` writes them to `harvest/out/`
- negatives (fixed contracts) for every kind, so precision is measured too

Run:

    bin/smithers eval audit/workflows/audit.tsx --cases audit/evals/pipeline.jsonl --suite pipeline --force
    bin/smithers eval audit/workflows/scan-reentrancy.tsx --cases audit/evals/reentrancy.jsonl --suite reentrancy --force

Add `"mode":"agent"` to a case input to score the LLM instead of the regex baseline.
