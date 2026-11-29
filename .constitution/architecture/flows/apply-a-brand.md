---
job: JOB-03
capabilities: [CAP-001, CAP-002, CAP-003, CAP-010, CAP-011, CAP-013, CAP-015, CAP-050, CAP-066]
boundaries: [BND-01, BND-02, BND-03, BND-04, BND-11]
view: sequence
certainty: assumed
assumption: "No code exists; nothing exercises this flow."
---
# Apply a brand once

```mermaid
sequenceDiagram
  participant Th as Brand Themer
  participant T as BND-02 theme
  participant D as BND-11 diagnostics
  participant S as BND-03 settings
  participant Ap as BND-04 appearance
  Th->>T: Source Colors or explicit values, type, shape, motion, component overrides
  T->>T: derive Color Roles from BND-01 values, check required contrast pairs
  T-->>D: failing pairs, values unchanged
  T-->>Th: prepared Theme and contrast report
  Th->>S: prepared Themes for the application
  S->>S: saved choice, else Device Preferences, else baseline
  S-->>Ap: effective Theme and settings on the region, before first paint
  Ap-->>Th: every component follows
```

## Failure path

A Theme that fails a contrast pair is applied as given, and each failing pair is reported. A saved choice that names a Theme the application no longer provides falls back to Device Preferences. With no typeface set, components use fonts on the device.
