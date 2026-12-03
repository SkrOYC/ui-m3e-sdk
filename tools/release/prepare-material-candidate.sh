#!/usr/bin/env bash
set -euo pipefail

candidate=${1:?Expected an AndroidX commit}
if [[ ! "$candidate" =~ ^[a-f0-9]{40}$ ]]; then
  echo "Invalid AndroidX commit: $candidate" >&2
  exit 1
fi

pinned=$(jq -er '.materialReference.commit' tools/release/verified-pins.json)
aggregate=$(jq -er '.source.aggregateSha256' reference/values/generated/index.json)
sed -i "s/$pinned/$candidate/g" \
  tools/intake/pinned-source.ts \
  tools/intake/generate-buttons-css.ts \
  packages/core/src/descriptions/{dialog,loading-indicator,menu,text-field}/generate-css.ts

pnpm intake
candidate_aggregate=$(jq -er '.source.aggregateSha256' reference/values/generated/index.json)
sed -i "s/$aggregate/$candidate_aggregate/g" packages/core/src/descriptions/text-field/generate-css.ts

node tools/intake/generate-buttons-css.ts
node packages/core/src/theme/generate-baseline.ts
pnpm --filter @ui-m3e-sdk/core build
node packages/core/src/theme/generate-base-css.ts
node packages/core/src/descriptions/switch/generate-css.ts
node packages/core/src/descriptions/navigation/generate-css.ts
node packages/core/src/descriptions/text-field/generate-css.ts --verify-compose
node packages/core/src/descriptions/dialog/generate-css.ts
node packages/core/src/descriptions/menu/generate-css.ts
bun run --no-env-file packages/core/src/descriptions/loading-indicator/generate-css.ts
