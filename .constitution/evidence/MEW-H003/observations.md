# Local WebDriver contract observations

A loopback HTTP endpoint drove the existing fixture pages in Playwright browsers. The endpoint checked the WebDriver path prefix, session capabilities and timeouts, authorization, navigation, asynchronous script result, and session deletion. Each full run made 14 requests.

| Browser configuration | Observed result |
| --- | --- |
| Chromium 125.0.6422.141 | Svelte, React, and Web Components passed button accessibility and touch-target checks, Loading Indicator server equivalence, and full, reduced, and restored region motion. The runner exited `0`. |
| Firefox 157.0 with `layout.css.at-scope.enabled=false` | The runner confirmed CSS `@scope` was unavailable. Button accessibility and touch-target checks passed in all three frameworks. All three Loading Indicator fixtures kept the morph in the reduced-motion region where the check expected only the fade. The runner reported each failure and exited `1`. |
| Mismatched Firefox version or an iOS Safari platform | The runner rejected the negotiated capability and deleted the session in both cases. |

The Loading Indicator observation used `/cases/loading-indicator/{svelte,react,web}?motion=full`. After activation, the check switched the nested region from `full` to `reduced` and back to `full` and inspected the shape's computed animation name. The reduced region should use `ui-m3e-loading-indicator-fade` by itself.

The local endpoint exercised the request and response contract with real fixture documents. Verify a production WebDriver service, real desktop macOS Safari, and the NFC-05 Firefox floor through MEW-H007 once the service and fixture route are available. Carry the reduced-motion defect into the component repair pass before promotion.
