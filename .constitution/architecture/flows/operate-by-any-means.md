---
job: JOB-04
capabilities: [CAP-030, CAP-031, CAP-032, CAP-033, CAP-034, CAP-035, CAP-036, CAP-037, CAP-038, CAP-072]
boundaries: [BND-03, BND-04, BND-05, BND-07, BND-09]
view: state
certainty: assumed
assumption: "No code exists; nothing exercises this flow."
---
# Operate the interface by any means

```mermaid
stateDiagram-v2
  [*] --> Resolved: page or region starts
  Resolved --> Resolved: Device Preference changes
  Resolved --> Overridden: application overrides a preference
  Overridden --> Resolved: override removed
  note right of Resolved
    BND-03 resolves, once per region:
    scheme, contrast, forced colors,
    motion, direction, text size, locale.
    BND-04, BND-05, and BND-07 follow.
  end note
```

## Failure path

If a preference can't be read, as on a server with no saved choice, the region starts from the Theme's defaults and is corrected before first paint in the browser. Under reduced motion, a Building Block that can't fade ends in its final state at once. If a Material Symbol from BND-09 doesn't load, its position keeps its space and the control keeps its accessible name.
