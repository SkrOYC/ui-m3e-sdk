---
job: JOB-03
capabilities: [CAP-001, CAP-002, CAP-003, CAP-010, CAP-011, CAP-013, CAP-015, CAP-050, CAP-066]
boundaries: [BND-01, BND-02, BND-03, BND-04]
view: sequence
certainty: assumed
assumption: "EPIC-M verified Theme composition and contrast reporting through public interfaces. The full saved-choice sequence before first paint remains an assumption of this flow."
---
# Apply a brand once

```mermaid
sequenceDiagram
  participant Th as Brand Themer
  participant T as BND-02 Theme
  participant S as BND-03 Settings Resolution
  participant Ap as BND-04 Appearance
  Th->>T: Source Colors or explicit values, type, shape, motion, component overrides
  T->>T: derive Color Roles from BND-01 values
  T-->>Th: prepared Theme
  Th->>T: check required contrast pairs during development or verification
  T-->>Th: structured report of each failing pair
  Th->>S: prepared Themes for the application
  S->>S: application override, inherited setting, saved choice, then default or Device Preference
  S-->>Ap: effective Theme and settings on the region, before first paint
  Note over S,Ap: Selecting another prepared Theme repeats this step without a reload
  Ap-->>Th: every component follows
```

## Failure path

When a contrast check finds a failing pair, Theme returns it to the caller and preserves the supplied values. The same report is available in development and production. Settings Resolution ignores obsolete saved Theme names and uses the remaining inputs and defaults. With no typeface set, components use fonts on the device.
