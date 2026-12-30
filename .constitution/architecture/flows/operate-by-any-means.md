---
job: JOB-04
capabilities: [CAP-030, CAP-031, CAP-032, CAP-033, CAP-034, CAP-035, CAP-036, CAP-037, CAP-038, CAP-072]
boundaries: [BND-03, BND-04, BND-05, BND-07, BND-09, BND-11]
view: state
certainty: assumed
assumption: "MEW-Q001 verified regional motion changes, Button touch targets and Menu scrolling in both inline directions. MEW-W002 repeated those desktop checks and verified Menu taps and scrolling on Android emulators and iOS simulators. On iOS 26.5 the popup covered its trigger before activation. Equivalent task completion by keyboard and screen reader still needs human review."
---
# Operate the interface by any means

```mermaid
stateDiagram-v2
  [*] --> FollowingDevice: page or region starts
  FollowingDevice --> FollowingDevice: Device Preference changes
  FollowingDevice --> Overridden: application overrides a setting
  Overridden --> FollowingDevice: override removed
  note right of FollowingDevice
    BND-04 and BND-05 follow scheme, contrast,
    forced colors, reduced motion, and text size
    directly in styles, with or without script.
  end note
  note right of Overridden
    BND-03 applies the effective settings to the region.
    The page supplies direction in its markup,
    and BND-03 reads it from the region or its ancestors.
    BND-07 formats dates, times, and numbers
    for the page's locale.
  end note
```

## Failure path

If script never loads, overrides and a saved choice don't apply, and components follow the Device Preferences. Under reduced motion, a Building Block that can't fade ends in its final state at once. If a Material Symbol from BND-09 doesn't load, its position keeps its space, the control keeps its accessible name, and BND-11 reports it during development.
