---
job: JOB-02
capabilities: [CAP-047, CAP-048, CAP-065, CAP-071]
boundaries: [BND-02, BND-04, BND-07, BND-09, BND-11]
view: sequence
certainty: assumed
assumption: "MEW-M001 exercised a packed consumer and MEW-Q001 verified Menu scrolling with scripts blocked. The effect on existing page styles and the cost of adding components one at a time remain unverified across applications."
---
# Adopt gradually

```mermaid
sequenceDiagram
  participant Team
  participant Page as Existing page
  participant Ad as BND-07 Framework Adapters
  participant Ap as BND-04 Appearance
  participant Sy as BND-09 Symbols
  Team->>Page: add one component
  Ad-->>Page: Parts carrying the library marker
  Ap-->>Page: styles for marked Parts only; the baseline Theme from BND-02 if none is set
  Team->>Sy: build the application
  Sy-->>Page: only the symbols the application uses
  Note over Page: Before script loads, appearance is correct and what the browser does unaided works
```

## Failure path

If script never loads, the component keeps its appearance, and what the browser does unaided keeps working. If a symbol name known only at run time isn't on the manual list, its position stays empty with its space and accessible name kept. BND-11 reports it during development.
