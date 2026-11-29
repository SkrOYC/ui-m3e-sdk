---
job: JOB-01
capabilities: [CAP-004, CAP-005, CAP-006, CAP-007, CAP-008, CAP-017, CAP-018, CAP-019, CAP-020, CAP-021, CAP-022, CAP-023, CAP-024, CAP-027, CAP-028, CAP-049, CAP-067]
boundaries: [BND-04, BND-05, BND-06, BND-07, BND-09]
view: sequence
certainty: assumed
assumption: "No code exists; nothing exercises this flow."
---
# Give several applications one design language

```mermaid
sequenceDiagram
  participant App as Application
  participant Ad as BND-07 adapter
  participant De as BND-06 description
  participant FL as Foundation Library
  participant Ap as BND-04 appearance
  App->>Ad: place a component with options
  Ad->>De: read name, options, rules, Parts
  Ad->>FL: create behavior and Parts
  Ad-->>App: markup with markers, state, and options on Parts
  Note over Ad,App: On a server, the adapter writes the same markup without a browser
  Ap-->>App: appearance from markers, state, options, Theme, and settings
  App->>Ad: person presses, types, or resizes past a Width Range
  Ad->>FL: update state
  Ad-->>App: new state on Parts; appearance and form follow
```

## Failure path

An unknown option falls back to the default, and BND-11 reports it. If one adapter's output differs from another's, BND-08 fails that adapter and the Component Family stays in preview. If server markup doesn't match activated markup, the equivalence check fails, because activation won't repair it.
