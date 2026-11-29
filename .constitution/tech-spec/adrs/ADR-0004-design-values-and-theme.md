---
id: ADR-0004
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged, and the owner ruled only the inputs (B1, C7, C15); the reader has not run on every token file."
---
# ADR-0004 Design values and Theme

## Context

Values come from the pinned Material Reference and are never typed by hand (CAP-057). Theme generation works without any component (CAP-075).

## Decision

- A purpose-built reader parses the Compose token files at the commit pinned in `stack.yaml`, resolves references, and fails on any form outside its grammar. It uses no Kotlin parser.
- Saved values are sorted JSON that keeps units, references, and source locations. Generators emit custom properties, typed names, spring easings, and shape data from it.
- A drift check fetches the pinned sources again, verifies checksums, and compares outputs byte for byte. Ordinary builds need no network.
- One supplement file holds values Compose lacks. A value taken from the behavior reference is part of the Material Reference; a value from neither source is a Deviation.
- The Theme module derives Color Roles with `material-color-utilities`, selecting the 2025 specification explicitly (U4). Only the Theme entry loads that library.
- Contrast checking returns every failing pair with its ratio and never changes a value.

## Alternatives considered

- **Opus and Codex designs** converged on all of the above.
- Regenerating at every build: rejected by ruling C7.
- A token interchange format as the saved form: tooling doesn't fully support the 2025.10 specification (U17).

## Consequences

Assumed until observed: Compose holds every First Tier measurement, and the token file format stays readable across releases.
