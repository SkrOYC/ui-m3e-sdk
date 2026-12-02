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

At `4e849bee2c8ea9131528488392d59906f7e0e9b5`, the local family scopes passed 516 current-browser cases and 172 oldest-Chromium cases. The full hosted suites passed 768 and 256 cases respectively. All 84 family comparisons in each environment matched the same immutable references with zero changed decoded RGBA pixels. The non-browser suite passed 196 tests. [GitHub Actions verification](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/46869027360)

The later Web overlay repair at `511abfa727ca38903534b3b2fa01f8b25be23ac3` passed 36 focused cases across all four projects. The prepared no-body Dialog fixture at `2fc549d45e6328648f8a29766c1feccf343617a0` passed 24 focused cases across the same projects after waiting for its existing strict equivalence assertion to settle. These focused checks cover the later changes. The hosted counts above describe their verified source.

## Outstanding initially open Menu placement

At a 280x280 viewport, open `/cases/menu/svelte?case=edge&open=true` with page scripts blocked. Observe the visible trigger and Menu bounds. Open the same route with page scripts enabled and wait for the fixture to settle. Repeat with `dir=rtl` and the `react` and `web` fixture paths. In Chromium, Firefox, WebKit, and oldest Chromium, the script-blocked Menu extends past the viewport and activation moves it into view. These observations cover 24 combinations of framework, direction, and browser.

In the current Chromium left-to-right example, the Menu top and height move from 272 CSS px and 280 CSS px to 8 CSS px and 208 CSS px. The trigger stays at 220 CSS px. The right-to-left example and oldest Chromium show the same vertical change. The earlier bounded CSS Anchor Positioning prototypes did not reproduce Foundation placement. The ordinary initially open Menu now preserves the popup and following control bounds in block and flex layouts, as well as the rendered pixels, accessible tree, and adopted Parts in the standard case. Activated edge placement and RTL pass the Menu tests.

MEW-F005 remains deferred to Stage 3 ADR-0006 for the initially open edge case. The four families remain at preview. MEW-H003 covers real desktop Safari and the oldest Firefox. Loading Indicator region motion overrides depend on CSS `@scope`, which Firefox enabled by default in version 146. The oldest-Firefox check must exercise those overrides before release. [Firefox 146 developer release notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/146#css)
