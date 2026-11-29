---
id: ADR-0006
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-28-interview-architecture.md, date: "2026-11-28", note: "C13 and C19; OD-02 closed by SPK-MEW-OD002" }
---
# ADR-0006 Component descriptions and adapters

## Context

One description per component is the source of everything that must be identical (C13), and each Launch Framework gets a small hand-written adapter (C19).

## Decision

- A description is a typed module in `core` with the fields in `contracts/component-surface.md`.
- Adapter option types are checked against the description, so a Parity break fails compilation. Fixture pages, the report catalog, reference documentation, and the Status Table are generated from descriptions.
- Behavior for a Material-only component is written once with the Foundation Library's primitive definition, which also declares its agent actions.
- The Svelte and React adapters render Foundation Library parts and pass the marker and option attributes; they carry no styles.
- The web adapter has a pure server function per component that writes complete, escaped light-DOM markup, including a form control's name, and an element that adopts that markup. The same function produces markup ahead of time.

## Alternatives considered

- **Opus and Codex designs** converged. Opus added the compile-time Parity check, which is adopted.
- Generated adapters: rejected by C19. Shadow DOM: Parts must stay reachable.

## Consequences

Assumed until observed:

- The typed-module form and the compile-time check are the designers' choices, not rulings.
- The server function reads part attributes through the Foundation Library's testing entry, to be reported upstream (ruling A32). When an element fills in its own markup, that entry also reaches the browser.
- The React adapter stays as small as the Svelte one, and adaptive navigation fits a description.
