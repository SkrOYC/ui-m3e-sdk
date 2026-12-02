---
id: ADR-0001
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T11 and T14; measured by SPK-MEW-OD005" }
---
# ADR-0001 Packages and module identity

## Context

A page must load one copy of the library and of the Foundation Library (`architecture/containers.md`), and a team can use any package manager.

## Decision

- Publish six packages at one version under the `@ui-m3e-sdk` scope (OD-01): `core`, `svelte`, `react`, `web`, `symbols`, and `testing`.
- Each adapter exports `.` and one entry per component. `web` also exports `./server`.
- `core` exports `./theme`, `./settings`, `./blocks`, `./diagnostics`, and `./css/*`. It also exposes the `.` entry and the `./descriptions` and `./behaviors` barrels.
- `core` exports each family's description at `./descriptions/FAMILY`, where `FAMILY` is the family slug. For families with behavior implemented in `core`, it exports that behavior at `./behaviors/FAMILY`. It exports shared adapter helpers at `./descriptions/adapter`. Adapter component entries use these subpaths to share one external `core` package and avoid eagerly loading unused families.
- The Foundation Library, the frameworks, and `core` are peers only. Ranges: the Foundation Library at `^0.1.0-beta.17`, `svelte >=5.33`, `react >=19`, and `core` at the exact Release version.
- `core` registers itself once per page. The library reports, during development, a second copy of `core` or of the Foundation Library copy that an adapter loads.

## Alternatives considered

- **Opus design:** this structure with a caret range. **Codex design:** the same packages with exact Foundation Library pins. `SPK-MEW-OD005` showed an exact pin makes npm refuse a newer beta, which contradicts CAP-069.
- `core` as a plain dependency: a strict layout hides it from the application, so stylesheet imports fail.

## Consequences

Assumed until observed:

- The six-package split and the export map are where both designers converged; the owner ruled only the package manager and the range.
- A duplicate that a package manager creates by itself is detected like the forced ones in the spike.
