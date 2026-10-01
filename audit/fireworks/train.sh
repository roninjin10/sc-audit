#!/usr/bin/env bash
# Supervised fine-tune on Fireworks from our eval-derived dataset.
# No Smithers here: firectl + a JSONL file. Needs firectl, signed in with `firectl signin`.
#   audit/fireworks/train.sh            # build the dataset, upload it, start the job
#   audit/fireworks/train.sh --dry-run  # build the dataset, print the firectl commands
set -euo pipefail
cd "$(dirname "$0")/../.."

dry_run=false
[[ "${1:-}" == "--dry-run" ]] && dry_run=true
run() { if $dry_run; then echo "\$ $*"; else "$@"; fi; }

mkdir -p audit/fireworks/out
bun audit/fireworks/to-dataset.ts > audit/fireworks/out/train.jsonl
echo "dataset: $(wc -l < audit/fireworks/out/train.jsonl | tr -d ' ') examples"

run firectl create dataset sc-audit-v1 audit/fireworks/out/train.jsonl
run firectl create sftj \
  --base-model accounts/fireworks/models/qwen3-8b \
  --dataset sc-audit-v1 \
  --output-model sc-auditor-v1 \
  --epochs 3
# When it finishes: point SEAT in audit/lib/agent.ts at the tuned model and rerun the evals.
# Ship only if it beats the current model on evals/*.jsonl.
