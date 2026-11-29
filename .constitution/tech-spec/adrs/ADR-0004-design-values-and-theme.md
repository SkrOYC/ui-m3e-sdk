---
id: ADR-0004
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged on this and the owner ruled only its inputs (B1, C7, C15); the intake reader has not been run on every token file."
---
# ADR-0004 Design values and Theme

## Context

Values come from the pinned Material Reference and are never typed by hand (CAP-057). Theme generation works without any component (CAP-075).

## Decision

- A purpose-built reader parses the Compose token files at the pinned commit, resolves references, and fails on any form it doesn't know. No Kotlin parser.
- Saved values are sorted JSON that keeps units, references, and source locations. Generators emit custom properties, typed names, spring easings, and shape data from it.
- A drift check fetches the pinned sources again, verifies checksums, and compares outputs byte for byte. Ordinary builds need no network.
- Values Compose lacks live in one supplement file, and each is listed as a Deviation.
- The Theme module derives Color Roles with `material-color-utilities`, selecting the 2025 specification explicitly. It loads that library only on its own entry, so a page with prepared Themes doesn't carry it.
- Contrast checking returns every failing pair with its ratio and never changes a value.

## Alternatives considered

- **Opus and Codex designs** converged on all of the above.
- Regenerating at every build: rejected by ruling C7.
- A token interchange format as the saved form: the current specification isn't fully supported by tooling.

## Consequences

Assumed until observed: Compose holds every First Tier measurement, and the token file format stays readable across releases.
