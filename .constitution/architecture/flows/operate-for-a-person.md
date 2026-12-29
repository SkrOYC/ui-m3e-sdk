---
job: JOB-05
capabilities: [CAP-041, CAP-042, CAP-043, CAP-076]
boundaries: [BND-06, BND-07, BND-08, BND-11, BND-12]
view: sequence
certainty: assumed
assumption: "The Navigation fixtures exercise discovery by name, refusal and successful action through the Agent Bridge. Equivalent access to every control and action across applications remains unverified."
---
# Operate the interface for a person

```mermaid
sequenceDiagram
  participant Ag as Operating Agent
  participant App as Application
  participant Br as Agent Bridge, in the Foundation Library
  participant C as Component from BND-07
  Note over App,Br: The application creates and controls the bridge
  Ag->>App: connect
  App->>Br: list components
  Br->>C: name, state, and the actions BND-06 declares
  Br-->>Ag: components by name
  Ag->>Br: perform an action
  alt action marked as needing a person
    Br->>App: ask for approval
    App-->>Br: approve or refuse
  end
  Br->>C: perform the action through its public behavior, from BND-12 for a Material-only component
  Br-->>App: change labeled as from an agent, which the application can refuse
```

## Failure path

An agent can't find a control with no accessible name. BND-11 reports it during development, and it fails the Release Gate in BND-08. A refused or unapproved action isn't performed. On a page that loads two copies of the Foundation Library, a bridge lists only its own components; the one-copy rule prevents this.
