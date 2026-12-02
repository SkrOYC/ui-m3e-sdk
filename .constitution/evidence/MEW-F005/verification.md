# Navigation, overlay, and Loading Indicator verification

The Svelte references were captured in devenv with the light scheme, reduced motion, and CSS screenshot scale. The overlay fixtures load pinned Roboto 3.016 and use deterministic icon artwork through the marked Parts. The capture command uses `conformance/cases/navigation/picture-capture.config.ts` and refuses to run in CI or overwrite an existing PNG. The comparison independently decodes Svelte, React, and Web renders against the committed reference in each browser.

| Case | PNG dimensions | Svelte references | Adapter comparisons per run |
| --- | ---: | ---: | ---: |
| Navigation bar | 599x64 | 4 | 12 |
| Navigation rail | 96x244 | 4 | 12 |
| Navigation expanded rail | 220x212 | 4 | 12 |
| Menu File actions | 640x420 | 4 | 12 |
| Dialog Share project | 640x420 | 4 | 12 |
| Loading Indicator contained | 48x48 | 4 | 12 |
| Loading Indicator uncontained | 48x48 | 4 | 12 |
| Total | | 28 | 84 |

Run `pnpm conformance` and `pnpm conformance:oldest` in devenv with `__EGL_VENDOR_LIBRARY_FILENAMES` set from `PLAYWRIGHT_MESA_EGL_VENDOR`. The Playwright 1.64.1 projects are Chromium 156.0.8078.4, Firefox 157, WebKit 27.2, and Chromium 125.0.6422.141.

The exercised Release Gates include Parts and accessibility-tree parity, server markup, both Navigation Width Range transitions, WCAG accessibility checks, host style isolation, RTL, forced colors, reduced motion, and relevant Agent Bridge actions. Touch cases measured 48x48 CSS px targets at each of the four Density Levels. Adjacent 48 CSS px Menu rows remained interactive, and the checker rejected both a 47 CSS px target and a blocked target.

## Local and hosted results

The complete local and hosted runs each passed 663 current-browser cases and 221 oldest-Chromium cases at `974074a15ba91ca278c63468820f3071aba36dcb`. All 84 family comparisons in each environment matched their immutable references with zero changed decoded RGBA pixels. The 194 non-browser tests, lint, format, typecheck, intake, build, and size checks also passed. [GitHub Actions verification](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/46852199122)

## Outstanding initially open Menu placement

At a 280x280 viewport, open `/cases/menu/svelte?case=edge&open=true` with page scripts blocked. Observe the visible trigger and Menu bounds. Open the same route with page scripts enabled and wait for the fixture to settle. Repeat with `dir=rtl` and the `react` and `web` fixture paths. In Chromium, Firefox, WebKit, and oldest Chromium, the script-blocked Menu extends above the viewport and activation moves it into view. These observations cover 24 combinations of framework, direction, and browser.

In the measured Chromium example, the Menu top and height move from −12 CSS px and 280 CSS px to 8 CSS px and 208 CSS px. The trigger top moves from −64 CSS px to 220 CSS px. A bounded CSS Anchor Positioning prototype tested modern and legacy property names and did not match the Foundation placement. The oldest Chromium prototype placed the Menu top at 272 CSS px with a height of 280 CSS px. The ordinary initially open Menu preserves its rendered pixels, bounds, accessible tree, and adopted Parts. Activated edge placement and RTL are covered by the passing Menu tests.

MEW-F005 remains deferred to Stage 3 ADR-0006 for the initially open edge case. The four families remain at preview. MEW-H003 covers real desktop Safari and the oldest Firefox.
