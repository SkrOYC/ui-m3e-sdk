# Risks

Each risk names a mitigation or the cheapest probe.

| # | Risk | Would change | Mitigation or probe |
| :--- | :--- | :--- | :--- |
| 1 | Appearance, motion, and press behavior were measured only in a simulated page. | BND-04, BND-05 | Probe in real browsers during Stage 3, before any appearance decision is pinned. Holds First Tier appearance work. |
| 2 | The server markup step reads part attributes through the Foundation Library's testing entry. | BND-07 | Report upstream and ask for a production entry (ruling A32); record the dependence publicly. |
| 3 | The web component adapter copies the Foundation Library's composition rules, and activation doesn't repair wrong markup. | BND-07 | The equivalence check in BND-08, run on every Foundation Library upgrade. |
| 4 | Hand-written adapters drift apart. | BND-07, NFC-01 | BND-08 runs the same checks against each adapter. |
| 5 | The shared-description approach was tried in two Launch Frameworks and on two simple components. | BND-06, BND-07 | Build the same two components in the third Launch Framework, and one complex family, early in the First Tier. |
| 6 | One Agent Bridge covers a mixed page only when frameworks share one copy of the Foundation Library. | CAP-041 on mixed pages | The one-copy rule in `containers.md`; Stage 3 decides how packaging guarantees it. |
| 7 | A spring expressed in styles restarts when interrupted, so it might lose its velocity. | BND-05 | Probe with risk 1. If it fails, press feedback becomes a script exception or a Deviation. |
| 8 | Finding symbol names in application code is unproven and differs by build tool. | BND-09 | Probe in Stage 3 with one build tool per Launch Framework. The manual list is the fallback. |
| 9 | Producing markup ahead of time is untested. | CAP-073 | Probe with risk 1. |
| 10 | The Agent Bridge is experimental upstream. | CAP-041 to CAP-043 | The outcome is promised and the mechanism labeled preview (ruling A19). |
| 11 | No effort budget exists for three adapters per component. | Cost, deferred in `prd/constraints.yaml` | Measure adapter size per component during the First Tier. |

## Threat notes

The only trust boundary is outside the library, between the Operating Agent and the application.

- **Elevation of privilege:** an agent performs an action a person didn't intend. The application marks such actions and approves them; components don't perform a marked action without approval (CAP-042).
- **Spoofing and repudiation:** the application relies on the Foundation Library to label a change as coming from an agent (CAP-043). The library adds no labeling of its own.
- **Tampering:** stale state in server markup survives activation (risk 3).
