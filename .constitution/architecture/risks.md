# Risks

| # | Risk | Would change | Mitigation or probe |
| :--- | :--- | :--- | :--- |
| 1 | `SPK-MEW-OD003` measured appearance, upgrade, forms, motion, and preferences in four browsers. The First Tier reviews found unverified Expressive coverage and gaps in the supported-browser matrix. | BND-04, BND-05, BND-08, NFC-01, NFC-05 | Measure native browser coverage early, then verify the final browser matrix and complete the person's review before promotion. Independently collect size, response, and motion measurements to guide later families. |
| 2 | The server markup step reads part attributes through the Foundation Library's testing entry. | BND-07 | Report upstream and ask for a production entry (ruling A32); record the dependence publicly. |
| 3 | The server markup step copies the Foundation Library's composition rules, and activation doesn't repair wrong markup. | BND-07 | BND-08 compares server markup with the settled activated markup (attributes are rewritten briefly during activation) for every component of that adapter, on every Foundation Library upgrade. The server step also writes a form control's name, which the Foundation Library's attribute reader omits. |
| 4 | Hand-written adapters drift apart. | BND-07, NFC-01 | BND-08 runs the same checks against each adapter. |
| 5 | The shared-description approach was tried in two Launch Frameworks, on two simple components, and nobody has measured the effort of three adapters per component. | BND-06, BND-07, the deferred cost class | Build the same two components in the third Launch Framework, and one complex family, early in the First Tier; record adapter size per component. |
| 6 | `SPK-MEW-OD005` found one copy of the Foundation Library under four package managers, but only forced a duplicate; a duplicate a package manager creates on its own is untested. | CAP-041 on mixed pages | The one-copy rule in `containers.md`; the library registers itself once per page and reports a second copy during development. |
| 7 | `SPK-MEW-OD004` found 12 of 15 symbol names in application code. In a development server no hook knows the names at start-up. | BND-09 | The manual list covers names the scan misses. Settle the development-server strategy with the first component that shows a symbol. |
| 8 | Press feedback is driven by script after activation (ruling T17), because a spring in styles restarts when interrupted. Before script loads, a pointer press falls back to a style transition. | BND-05 | The two paths must look alike at rest; the person's review of the button covers it. |
| 9 | Producing markup ahead of time is untested. | CAP-073 | Produce one First Tier component ahead of time and compare it with server markup using the check in risk 3. |
| 10 | `SPK-MEW-OD003`: with unlayered, marker-first styles the host page overrode 0 of 208 declared properties in seven of eight common setups. A more specific host rule still overrides 21 to 23. | BND-04, CAP-047 | Styles stay outside any cascade layer (OD-03). A team overrides through custom properties. |
| 11 | Two Releases meet on one page, or markup from one Release is activated by another's script. | CAP-067 | The one-copy rule; the library reports a second copy during development (ADR-0001). |

## Threat notes

- **Elevation of privilege:** an Operating Agent performs an action a person didn't intend. The trust decision sits outside the library: the application marks such actions and approves them, and components don't perform a marked action without approval (CAP-042).
- **Spoofing and repudiation:** the application relies on the Foundation Library to label a change as coming from an agent. Components pass that label through and add none of their own (CAP-043).
- **Injection:** the server markup step writes application text into markup outside any framework's renderer. It must escape that text.
