---
job: JOB-06
capabilities: [CAP-017, CAP-051, CAP-052, CAP-053, CAP-054, CAP-055, CAP-056, CAP-057, CAP-058, CAP-068, CAP-074]
boundaries: [BND-01, BND-06, BND-08, BND-10, BND-11]
view: state
certainty: assumed
assumption: "The Status Table and preview implementations exist. The First Tier has yet to exercise promotion through the complete coverage and approval checks."
---
# Judge readiness and upgrade safely

```mermaid
stateDiagram-v2
  [*] --> Planned: family listed in the Status Table
  Planned --> Preview: described in BND-06, usable in every Launch Framework
  Preview --> Released: Full applicable Expressive coverage is verified, BND-08 passes the automated gates, and a person approves appearance and motion
  Released --> Released: an update is adopted only when every released family still passes
  note right of Preview
    BND-10 derives the Status Table from each description.
    A dated reference defines applicable family coverage.
    BND-08 records behavior and appearance evidence.
  end note
  note right of Released
    A reference update regenerates values in BND-01
    as one reviewed change, with a note on what changed.
    BND-11 reports incorrect use after an upgrade.
  end note
```

Prepare the First Tier readiness evidence and reference measurements while coverage verification is in progress. Use those measurements to guide later preview work and investigate regressions. The first Release follows First Tier promotion and the supported-browser verification. Each Release names its Foundation Library version and Material Reference.

## Failure path

Missing or unverified applicable coverage keeps a Component Family at preview. If a reference value conflicts with the accessibility requirement, accessibility prevails and the difference joins the Deviation list after approval. If a browser case lacks evidence, hold the affected promotion and Release while independent preview work proceeds. If saved values no longer match the pinned reference, the check fails and nothing is released until they're regenerated. If a Foundation Library defect with no workaround blocks a gate, the family stays at preview with the limitation documented. If an update makes a released family fail a gate, the update waits.
