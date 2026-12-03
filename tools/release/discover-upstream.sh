#!/usr/bin/env bash
set -euo pipefail

pins=tools/release/verified-pins.json
foundation_pin=$(jq -er '.foundation.version' "$pins")
material_pin=$(jq -er '.materialReference.commit' "$pins")

registry=$(curl -fsSL --retry 3 https://registry.npmjs.org/@ui-sdk%2Fcore)
foundation=$(jq -er '."dist-tags".latest' <<< "$registry")
if [[ ! "$foundation" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9a-zA-Z.-]+)?(\+[0-9a-zA-Z.-]+)?$ ]]; then
  echo "Invalid Foundation Library version: $foundation" >&2
  exit 1
fi
if ! jq -e --arg pin "$foundation_pin" --arg candidate "$foundation" '
  .time[$pin] != null and .time[$candidate] != null
' <<< "$registry" > /dev/null; then
  echo "Foundation Library publication date is unavailable" >&2
  exit 1
fi
if ! jq -e --arg pin "$foundation_pin" --arg candidate "$foundation" '
  .time[$candidate] > .time[$pin]
' <<< "$registry" > /dev/null; then
  foundation=
fi

material_metadata=$(curl -fsSL --retry 3 https://dl.google.com/dl/android/maven2/androidx/compose/material3/material3/maven-metadata.xml)
material_version=$(sed -nE 's@.*<latest>([^<]+)</latest>.*@\1@p' <<< "$material_metadata")
if [[ ! "$material_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9a-zA-Z.-]+)?$ ]]; then
  echo "Invalid Compose Material3 version: $material_version" >&2
  exit 1
fi
material_notes=$(curl -fsSL --retry 3 https://developer.android.com/jetpack/androidx/releases/compose-material3)
material=$({ grep -F "androidx.compose.material3:material3-*:$material_version</code> is released" <<< "$material_notes" || true; } |
  sed -nE 's@.*https://android.googlesource.com/platform/frameworks/support/\+log/[a-f0-9]{40}\.\.([a-f0-9]{40})/compose/material3".*@\1@p')
if [[ ! "$material" =~ ^[a-f0-9]{40}$ ]]; then
  echo "No unique source commit found for Compose Material3 $material_version" >&2
  exit 1
fi
if [[ "$material" == "$material_pin" ]]; then
  material=
else
  pinned_date=$(gh api "repos/androidx/androidx/commits/$material_pin" --jq '.commit.committer.date')
  candidate_date=$(gh api "repos/androidx/androidx/commits/$material" --jq '.commit.committer.date')
  if [[ "$candidate_date" < "$pinned_date" || "$candidate_date" == "$pinned_date" ]]; then
    material=
  fi
fi

jq -cn --arg foundation "$foundation" --arg material "$material" --arg version "$material_version" '
  { include: [
    { upstream: "foundation", candidate: $foundation, version: $foundation },
    { upstream: "material", candidate: $material, version: $version }
  ] | map(select(.candidate != "")) }
'
