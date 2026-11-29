# Risks

| # | Risk | Would change | Mitigation or probe |
| :--- | :--- | :--- | :--- |
| 1 | Appearance, motion, press behavior, element upgrade timing, and form submission were measured only in a simulated page. | BND-04, BND-05, OD-02, CAP-020 | Probe in real browsers during Stage 3, before any appearance decision is pinned. Holds First Tier appearance work. |
| 2 | The server markup step reads part attributes through the Foundation Library's testing entry. | BND-07 | Report upstream and ask for a production entry (ruling A32); record the dependence publicly. |
| 3 | The server markup step copies the Foundation Library's composition rules, and activation doesn't repair wrong markup. | BND-07 | BND-08 compares server markup with activated markup for every component of that adapter, on every Foundation Library upgrade. |
| 4 | Hand-written adapters drift apart. | BND-07, NFC-01 | BND-08 runs the same checks against each adapter. |
| 5 | The shared-description approach was tried in two Launch Frameworks, on two simple components, and nobody has measured the effort of three adapters per component. | BND-06, BND-07, the deferred cost class | Build the same two components in the third Launch Framework, and one complex family, early in the First Tier; record adapter size per component. |
| 6 | One Agent Bridge covers a mixed page only when frameworks share one copy of the Foundation Library. | CAP-041 on mixed pages | The one-copy rule in `containers.md`; Stage 3 decides how packaging guarantees it. |
| 7 | Finding symbol names in application code is unproven and differs by build tool. | BND-09 | Probe in Stage 3 with one build tool per Launch Framework. The manual list is the fallback. |
| 8 | A spring expressed in styles restarts when interrupted, so it might lose its velocity. | BND-05 | Probe with risk 1. If it fails, press feedback joins the script list or becomes a Deviation. |
| 9 | Producing markup ahead of time is untested. | CAP-073 | Produce one First Tier component ahead of time and compare it with server markup using the check in risk 3. |
| 10 | The host page's own styles reach the library's Parts, which sit in the page, and can override the library's. | BND-04, CAP-047 | Render the First Tier on a page with a common style reset and compare with the NFC-01 pictures. |
| 11 | Two Releases meet on one page, or markup from one Release is activated by another's script. | CAP-067 | The one-copy rule; Stage 3 decides whether the library detects and reports a second copy. |

## Threat notes

- **Elevation of privilege:** an Operating Agent performs an action a person didn't intend. The trust decision sits outside the library: the application marks such actions and approves them, and components don't perform a marked action without approval (CAP-042).
- **Spoofing and repudiation:** the application relies on the Foundation Library to label a change as coming from an agent. Components pass that label through and add none of their own (CAP-043).
- **Injection:** the server markup step writes application text into markup outside any framework's renderer. It must escape that text.
