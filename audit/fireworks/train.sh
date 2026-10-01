#!/usr/bin/env bash
# Supervised fine-tune on Fireworks from our eval-derived dataset.
# No Smithers here: firectl + a JSONL file. Needs FIREWORKS_API_KEY.
# Pass --dry-run to print the commands without calling Fireworks.
set -euo pipefail
cd "$(dirname "$0")/../.."
run() { if [[ "${1:-}" == "--dry-run" ]]; then shift; echo "\$ $*"; else shift; "$@"; fi; }
mode="${1:-}"

mkdir -p audit/fireworks/out
bun audit/fireworks/to-dataset.ts > audit/fireworks/out/train.jsonl
echo "dataset: $(wc -l < audit/fireworks/out/train.jsonl) examples"

run "$mode" firectl create dataset sc-audit-v1 audit/fireworks/out/train.jsonl
run "$mode" firectl create sftj \
  --base-model accounts/fireworks/models/qwen3-8b \
  --dataset sc-audit-v1 \
  --output-model sc-auditor-v1 \
  --epochs 3
# When it finishes: point lib/agent.ts at the tuned model and rerun the evals.
# Ship only if it beats the current model on audit/evals/*.jsonl.
