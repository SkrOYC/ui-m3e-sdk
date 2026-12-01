---
id: ADR-0004
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged, and the owner ruled the inputs (B1, C7, C15) and, during EPIC-B execution, the hybrid baseline; the reader has since run on every token file at the pinned commit, while readability across future releases and the remaining consequences stay unobserved."
---
# ADR-0004 Design values and Theme

## Context

Values come from the pinned Material Reference and are never typed by hand (CAP-057). Theme generation works without any component (CAP-075).

A physical fact measured during EPIC-B execution (MEW-B004, commit `a0e3870`) bounds what derivation can mean: the pinned Material Reference's static baseline schemes predate the 2025 color specification, and `@material/material-color-utilities` 0.4.0 with `specVersion: '2025'` cannot reproduce them. TonalSpot derivation from the baseline Source Color `#6750a4` alone matches only 6 of the 48 pinned light roles and 2 of the 48 pinned dark roles at standard contrast; supplying all six baseline palette key colors as derivation anchors still matches no more than 3 of 48 roles in either scheme. No derivation input reproduces the pinned static baseline through the 2025 specification, and the pinned reference carries no medium or high contrast schemes at all. The owner ruled during EPIC-B execution: document the hybrid baseline.

## Decision

- A purpose-built reader parses the Compose token files at the commit pinned in `stack.yaml`, resolves references, and fails on any form outside its grammar. It uses no Kotlin parser.
- Saved values are sorted JSON that keeps units, references, and source locations. Generators emit custom properties, typed names, spring easings, and shape data from it.
- A drift check fetches the pinned sources again, verifies checksums, and compares outputs byte for byte. Ordinary builds need no network.
- One supplement file holds values Compose lacks. A value taken from the behavior reference is part of the Material Reference; a value from neither source is a Deviation.
- The Theme module derives Color Roles with `material-color-utilities`, selecting the 2025 specification explicitly (U4). Only the Theme entry loads that library. Derivation governs every Theme built from a Source Color, at every contrast level; it never claims to reproduce the static baseline.
- The baseline Theme is hybrid, by the owner's EPIC-B ruling. Its standard-contrast light and dark schemes are the exact pinned Material Reference values, generated from `reference/values` and never derived — this is what CAP-065's "built from the Material Reference's baseline values" means, and CAP-057 holds because those numbers come from the pinned reference by construction. Its medium and high contrast schemes are derived with the 2025 specification from the baseline Source Color, because the pinned reference carries no contrast-adjusted values to generate from.
- The baseline's contrast levels are therefore not one continuous scheme: standard is pinned reference truth, while medium and high are 2025-specification derivations anchored on the baseline Source Color, not contrast adjustments of the pinned standard schemes. Crossing from standard to medium or high contrast in the baseline Theme crosses that boundary.
- Contrast checking returns every failing pair with its ratio and never changes a value.

## Alternatives considered

- **Opus and Codex designs** converged on the reader, the saved form, the drift check, the supplement, derivation with the 2025 specification, and non-mutating contrast checking.
- Regenerating at every build: rejected by ruling C7.
- A token interchange format as the saved form: tooling doesn't fully support the 2025.10 specification (U17).
- Deriving the baseline standard schemes through the 2025 specification anyway, or switching derivation to the 2021 specification for the baseline: rejected by the owner's EPIC-B ruling in favor of the hybrid — exact generated pinned values where the reference is exact, explicit 2025 derivation everywhere derivation applies.

## Consequences

Assumed until observed: Compose holds every First Tier measurement, and the token file format stays readable across releases.

Observed during EPIC-B execution: a Theme derived from the baseline's own Source Color `#6750a4` is not the baseline Theme — at standard contrast its derived light `primary` is `#655789` where the pinned baseline carries `#6750a4` — so re-deriving from the baseline Source Color and using the baseline are visibly different choices. Applications that raise the baseline Theme's contrast level leave pinned reference truth for 2025-specification derivation at the same time, so the change is not a pure contrast adjustment.
