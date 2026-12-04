# Resilience

## Error surfaces

BND-11 delivers catalog diagnostics during development. BND-02 returns structured contrast results to its caller in development and production.

## Partial failure

| Condition | Handled by | Source |
| :--- | :--- | :--- |
| No Theme set | BND-02, BND-04 | CAP-065 |
| Script not loaded, or never loads | BND-04 | CAP-071 |
| Incorrect use, including a control with no accessible name | BND-07, BND-11 | CAP-068 |
| Material Symbol missing or not loaded | BND-07, BND-09 | CAP-072 |
| Theme value fails a contrast pair | BND-02 | CAP-015 |
| Foundation Library version differs | BND-07, BND-11 | CAP-069 |
| Server can't run the library's code | BND-07 | CAP-073 |
| Browser lacks a feature outside the supported set: a simpler, correct result | BND-04, BND-05 | Ruling B6 |
| Reference source unreachable: no effect on a build, because saved values are used | BND-01 | Ruling C7 |
| Markup from one Release activated by another Release's script: unsupported; a page loads one copy of the library | BND-07 | `containers.md` |

## State, security, telemetry

- The application owns durable state. The library holds only transient interaction state.
- The library has no identity, accounts, or stored data, and sends nothing anywhere. The threat notes are in `risks.md`.
