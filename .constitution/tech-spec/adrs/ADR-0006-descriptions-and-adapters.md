---
id: ADR-0006
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "C13, C19; SPK-MEW-OD002" }
---
# ADR-0006 Component descriptions and adapters

## Context

One description per component is the source of everything that must be identical (C13), and each Launch Framework gets a small hand-written adapter (C19).

## Decision

- A description is a typed module in `core`: the component's name, options and defaults, how options map to attributes, rules with a report identifier and a safe default, Parts with their markers, agent actions, Width Range forms, status, and example cases.
- Adapter option types are checked against the description, so a Parity break fails compilation. Fixture pages, the report catalog, reference documentation, and the Status Table are generated from descriptions.
- Behavior for Material-only components is written once with the Foundation Library's primitive definition, ending with its agent actions.
- The Svelte and React adapters render Foundation Library parts and pass the marker and option attributes; they carry no styles.
- The web adapter has a pure server function per component that writes complete, escaped light-DOM markup, and an element that adopts that markup. The same function produces markup ahead of time. The server function writes the form `name` itself.

## Alternatives considered

- **Opus and Codex designs** converged. Opus added the compile-time Parity check, which is adopted.
- Generated adapters: rejected by C19. Shadow DOM: Parts must stay reachable.

## Consequences

Assumed until observed: the server function reads part attributes through the Foundation Library's testing entry, which is reported upstream (ruling A32); the React adapter stays as small as the Svelte one; and adaptive navigation fits the description shape.
