---
job: JOB-01
capabilities: [CAP-004, CAP-005, CAP-006, CAP-007, CAP-008, CAP-017, CAP-018, CAP-019, CAP-020, CAP-021, CAP-022, CAP-023, CAP-024, CAP-027, CAP-028, CAP-049, CAP-067]
boundaries: [BND-04, BND-06, BND-07, BND-08, BND-11, BND-12]
view: sequence
certainty: assumed
assumption: "MEW-Q001 verified Compose Button picture Parity and Loading Indicator server equivalence across the Launch Frameworks. MEW-W002 sampled one state per First Tier family on 33 desktop targets. All 297 picture sets matched across adapters within each session. Three of 27 Android emulator picture sets differed. Full Parity across applications and Component Families remains unverified."
---
# Give several applications one design language

```mermaid
sequenceDiagram
  participant App as Application
  participant Ad as BND-07 Framework Adapters
  participant De as BND-06 Component Descriptions
  participant Be as BND-12 Component Behaviors
  participant FL as Foundation Library
  participant Ap as BND-04 Appearance
  App->>Ad: place a component with options
  Ad->>De: read name, options, rules, Parts
  Ad->>FL: create behavior and Parts for a shipped component
  Ad->>Be: create behavior for a Material-only component
  Ad-->>App: markup with markers, state, and options on Parts
  Note over Ad,App: On a server, the adapter writes the same markup without a browser
  Ap-->>App: appearance from what's on Parts and on the region
  Note over App,Ap: Adapters of two Launch Frameworks on one page read the same region
  App->>Ad: a person presses, types, or resizes past a Width Range
  Ad-->>App: updated state on Parts; appearance and form follow
```

## Failure path

An unknown option falls back to the default, and BND-11 reports it. If one adapter's output differs from another's, BND-08 fails that adapter and the Component Family stays at preview. If server markup doesn't match activated markup, BND-08's equivalence check fails, because activation won't repair it.
