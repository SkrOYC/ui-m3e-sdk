---
id: ADR-0001
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T11, T14; SPK-MEW-OD005" }
---
# ADR-0001 Packages and module identity

## Context

A page must load one copy of the library and of the Foundation Library (`architecture/containers.md`), and a team may use any package manager.

## Decision

- Publish six packages at one version under the scope OD-01 will name: `core`, `svelte`, `react`, `web`, `symbols`, and `testing`.
- Each adapter exports `.` and one entry per component. `web` also exports `./server`. `core` exports `./theme`, `./settings`, `./blocks`, `./descriptions`, `./diagnostics`, and `./css/*`.
- The Foundation Library, the frameworks, and `core` are peers only, never dependencies. The Foundation Library range is `^0.1.0-beta.17`; `core` is an exact peer of each adapter.
- `core` registers itself once per page. A second copy of it, or of the Foundation Library copy an adapter loads, is reported during development.

## Alternatives considered

- **Opus design:** this structure, with a caret range. **Codex design:** the same six packages with exact Foundation Library pins. `SPK-MEW-OD005` showed an exact pin makes npm refuse to install a newer beta, which contradicts CAP-069.
- `core` as a plain dependency: a strict layout hides it from the application, so stylesheet imports fail.

## Consequences

Assumed until observed: a team installs several package names per framework, and a duplicate that a package manager creates on its own is detected the same way as the forced ones in the spike.
