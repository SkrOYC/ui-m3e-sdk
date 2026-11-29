---
id: ADR-0009
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "A2, A31, A36, T4, T14" }
---
# ADR-0009 Releases and compatibility

## Context

Preview Releases can break, always with a note (A36). Each names one verified Foundation Library version (A31).

## Decision

- One version for all packages. Before 1.0, a minor version carries breaking changes, appearance changes, a new verified Foundation Library version, or a new Material Reference. A patch carries fixes with no visible change.
- A check rejects a major version and requires an adaptation section in every minor.
- Hosted workflows: one runs every check on every change; one builds, packs, and publishes a Release with provenance after the cloud browser run passes; one deploys the documentation site; one runs the gates on a schedule against newer upstream versions and opens an issue without adopting them.

## Alternatives considered

- **Opus and Codex designs** converged on the versioning tool and trusted publishing. Opus added the scheduled upstream run, which is adopted because CAP-074 needs early warning.
- Notes generated from commits: they can't carry adaptation guides.

## Consequences

Assumed until observed: the versioning tool works with the pnpm catalog; if it doesn't, the fallback is a small pack-and-publish script.
