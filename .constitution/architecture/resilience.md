# Resilience

The archetype is Library/SDK, so resilience means clear error surfaces, defined behavior under partial failure, and compatibility under failure.

## Error surfaces

BND-11 is the only way the library reports a problem. Each report has a stable identifier and names the component, the cause, and the fix. Reports appear in development only; a live application gets the safe fallback and no output (CAP-068).

## Partial failure

| Condition | Behavior | Source |
| :--- | :--- | :--- |
| No Theme set | Baseline Theme | CAP-065 |
| Script not loaded, or never loads | Correct appearance; browser-native behavior keeps working | CAP-071 |
| Unknown option value | Default option; reported | CAP-068 |
| Control with no accessible name | Rendered; reported as the most serious kind | CAP-068, C2 |
| Material Symbol missing or not loaded | Space kept, accessible name kept; reported | CAP-072 |
| Theme value fails a contrast pair | Applied as given; reported | CAP-015 |
| Foundation Library version differs | Runs; both versions reported | CAP-069 |
| Server can't run the library's code | Markup prepared ahead of time, or filled in on activation | CAP-073 |
| Browser lacks a newer feature | Simpler, correct result; newer features are never required | NFC-05 |
| Reference source unreachable | No effect on a build; saved values are used | C7 |

## State integrity

- The application owns durable state. The library holds only transient interaction state.
- Server markup must be exact, because activation doesn't repair it. BND-08 compares server markup with activated markup for every web component and runs on each Foundation Library upgrade.
- Saved values are checked against the reference; a mismatch fails the check, not the build.

## Security and identity

The library has no identity, accounts, or stored data. One trust decision exists: whether an Operating Agent may perform an action. The application owns the Agent Bridge and makes that decision (C4). Components declare what an agent may do, pass the application's markers through, and label agent changes (CAP-042, CAP-043).

## Telemetry and configuration

The library sends nothing anywhere. Configuration is the effective settings from BND-03 and the options on each component.
