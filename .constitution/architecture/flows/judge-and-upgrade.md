---
job: JOB-06
capabilities: [CAP-051, CAP-052, CAP-053, CAP-054, CAP-055, CAP-056, CAP-057, CAP-058, CAP-068]
boundaries: [BND-01, BND-06, BND-08, BND-10, BND-11]
view: state
certainty: assumed
assumption: "No code exists; nothing exercises this flow."
---
# Judge readiness and upgrade safely

```mermaid
stateDiagram-v2
  [*] --> Planned: family listed in the Status Table
  Planned --> Preview: described in BND-06, usable in every Launch Framework
  Preview --> Released: BND-08 passes every Release Gate in every Launch Framework
  Released --> Preview: a new Material Reference or Foundation Library version fails a gate
  note right of Preview
    BND-10 derives the Status Table from each description.
    Each Release names its Foundation Library version
    and Material Reference.
  end note
  note right of Released
    A reference update regenerates values in BND-01
    as one reviewed change, with a note on what changed.
    BND-11 reports incorrect use after an upgrade.
  end note
```

## Failure path

If a reference value conflicts with the accessibility requirement, accessibility prevails and the difference joins the Deviation list. If saved values no longer match the pinned reference, the check fails and nothing is released until they're regenerated. If a Foundation Library defect blocks a gate, the family is released with a recorded workaround or a documented limitation.
