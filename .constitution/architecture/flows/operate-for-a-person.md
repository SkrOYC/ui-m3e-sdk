---
job: JOB-05
capabilities: [CAP-041, CAP-042, CAP-043]
boundaries: [BND-06, BND-07]
view: sequence
certainty: assumed
assumption: "No code exists; nothing exercises this flow."
---
# Operate the interface for a person

```mermaid
sequenceDiagram
  participant Ag as Operating Agent
  participant App as Application
  participant Br as Agent Bridge, in the Foundation Library
  participant C as Component from BND-07, described by BND-06
  Ag->>App: connect
  App->>Br: list components
  Br->>C: name, state, declared actions
  Br-->>Ag: components by name
  Ag->>Br: perform an action
  alt action marked as needing a person
    Br->>App: ask for approval
    App-->>Br: approve or refuse
  end
  Br->>C: perform the action through its public behavior
  C-->>App: change labeled as from an agent, refusable
```

## Failure path

An agent can't find a control with no accessible name; BND-11 reports it in development, and it fails the Release Gate. A refused or unapproved action isn't performed. On a page that loads two copies of the Foundation Library, a bridge lists only its own components; the one-copy rule prevents this.
