# Card Expressive review

Reviewed the mutable official pages on 2026-12-03 at 05:01 UTC and the SDK at revision `e87747ff601e6c84bbd7e7c99b9a8eb3c94006e6` (MEW-J007). Card remains in preview.

## Target and scope

The reference shows elevated, filled, and outlined containers in light and dark. Elevation separates the elevated card from the background. The filled card uses surface container highest, and the outlined card pairs surface with outline variant. The state diagrams show hover, focus, press, drag, and disabled for each variant. Container size follows content, with symmetric 12-unit corners, start-aligned labels, and 16-unit side padding in the measurement example. [Overview](https://m3.material.io/components/cards/overview) · [Specs](https://m3.material.io/components/cards/specs)

A directly actionable card is a button or link with its own focus and touch or pointer ripple. A static card can hold independent controls. Media, headlines, supporting text, overflow, dividers, and actions are optional. Grids, lists, carousels, breakpoint reflow, navigation, and scrolling describe surrounding application layouts. Swipe and reorder guidance includes a single-pointer alternative. The applicability of dragged-state elevation and container transforms to the standalone SDK Card is open. [Guidelines](https://m3.material.io/components/cards/guidelines) · [Accessibility](https://m3.material.io/components/cards/accessibility)

The numeric reference is Compose Material3 1.5.0 at AndroidX `919e948eaa351c590e7e6fc89d4014fad7a6e78c`. It supplies ElevatedCardTokens, FilledCardTokens, OutlinedCardTokens, and system shape, elevation, state, and motion values. The behavior uses Foundation Library 0.1.0-beta.17. [Source inventory and checksums](../values/generated/sources.json) · [Generated Card values](../../packages/core/css/components/card.generated.css) · [Stack pins](../../.constitution/tech-spec/stack.yaml)

Official headings declare Google Sans. Google Sans and Google Sans Text loaded in the page. Labels such as “Play relaxing songs” and “Disabled” are pixels in the example images, and video labels are baked in. The rendered page provides no exact artwork font declaration. The Svelte fixture declares `16px system-ui`, and Chromium identified Public Sans Regular for the filled label. [Fixture stylesheet](../../conformance/cases/card/fixture.css) · [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

## Rendered comparison

In `/cases/card/svelte`, the `[data-static]` samples show pale raised, filled, and outlined surfaces in light, with the same distinctions in dark right-to-left (RTL). Each measures 180 × 96 CSS px, with 12 CSS px equal corners and a 1 CSS px outlined border. The fixed grid and 24 CSS px text inset come from the fixture. The browser moved text to inline start in RTL. The shared stylesheet uses one radius for all four corners, including hover, focus, press, and disabled treatments. No asymmetric corner sub-token applies. [Chromium baseline](../../conformance/cases/card/baselines/chromium/variants-and-states.png) · [Card styles](../../packages/core/css/components/card.css)

“Open details” is an elevated native button. Hover raises the shadow from 0/1/2 to 0/3/6 CSS px and adds an 8% full-surface layer. Held press returns the shadow to its resting elevation and raises the layer to 10%. Keyboard focus draws a rounded 3 CSS px outline and a 10% layer. Space and Enter activate, as does pointer release. “Unavailable card” is a disabled filled button. Its text retains the ordinary on-surface color while the illustrated reference uses subdued disabled labels. [SDK state samples](evidence/card-motion.png) · [Fixture](../../conformance/cases/card/fixture.svelte)

### Motion

I sampled the official Accessibility touch, cursor, and keyboard clips at 20 frames per second (fps). The mutable clips were retrieved at 05:01:30, 05:01:40, and 05:01:50 UTC on 2026-12-03. The touch recording shows a growing circular cue over the card near 0.900–1.100 s. The cursor recording darkens the hovered surface and changes its tint during click near 2.000–2.500 s. The keyboard recording changes a grouped focus outline at 1.500 s to a single-card outline by 4.250 s and moves it to the next card at 6.500 s. The grouped arrow-key example belongs to the collection composition. The official page provides no dedicated reduced-motion clip.

| Clip | Review range |
| --- | --- |
| [Touch tap, Accessibility clip 1](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuonrmp-GM3-Components-Cards-Accessibility-1-v01%203.21.14%E2%80%AFPM.mp4?alt=media) | 0–4.016667 s |
| [Cursor hover and click, Accessibility clip 3](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuoolew-GM3-Components-Cards-Accessibility-2-v01%203.24.03%E2%80%AFPM.mp4?alt=media) | 0–5.500 s |
| [Keyboard, Accessibility clip 4](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuop9fg-GM3-Components-Cards-Accessibility-3-v01.mp4?alt=media) | 0–9.650 s |

I inspected the Svelte Chromium recordings `card-normal.webm` from 0–4.200 s and `card-reduced.webm` from 0–3.680 s at 24 fps. On normal hover the shadow and tint interpolate at 1.280–1.400 s. At 1.760 s the held surface is uniformly tinted. On release the tint and elevation approach rest before the keyboard outline arrives by 2.240 s. The device-reduced sample keeps a tint fade at 1.040–1.160 s while the shadow changes in one step. Both use about 183 ms for state-layer opacity. The computed shadow duration changes from about 183 ms to zero. The sampled press shows a uniform tint throughout, in contrast to the localized cue in the reference. [Normal and device-reduced SDK frames](evidence/card-motion.png) · [Motion decision](../../.constitution/tech-spec/adrs/ADR-0005-motion-and-shape.md)

### Parity

The Card-only Playwright run passed 64 cases with Chromium, Firefox, WebKit, and the configured oldest Chromium. It covers Svelte, React, and web components for rest variants, server and activated markup, accessibility equivalence, native and approved agent activation, reduced effects, and nested motion settings. The Card tests assert computed appearance and equivalence. The checked-in variants picture is a corroborating fixture reference. [Card conformance](../../conformance/cases/card/card.test.ts)

## Gaps

- **CARD-01 · Missing coverage.** The actionable elevated card uses a full-surface press tint. The reference calls for a localized touch and pointer ripple. [Recorded SDK press](evidence/card-motion.png) · [Reference interaction](https://m3.material.io/components/cards/accessibility#interaction-amp-style)
- **CARD-02 · Missing coverage.** The disabled filled fixture inherits ordinary on-surface text. The illustrated disabled treatment lowers label emphasis. Verify the intended web contrast and content treatment across variants. [Card styles](../../packages/core/css/components/card.css) · [Reference state diagrams](https://m3.material.io/components/cards/specs)
- **CARD-03 · Unverified coverage.** The fixture covers the resting variants, elevated interactive states, and filled disabled. Compare the remaining filled and outlined interactive states, elevated and outlined disabled states, and the dark interaction set. A directly actionable link and a static card with nested independent controls also need web composition evidence. [Case markup](../../conformance/cases/card/fixture.svelte) · [Reference anatomy and states](https://m3.material.io/components/cards/guidelines)
- **CARD-04 · Unverified coverage.** Decide whether dragged-state appearance, swipe or reorder feedback, and the expressive expansion transform are standalone Card requirements or application composition. Compare applicable light, dark, and reduced treatments after that ruling. [Reference behavior](https://m3.material.io/components/cards/guidelines#behavior) · [Card description](../../packages/core/src/descriptions/card/description.ts)

The [Deviation registry](../deviations.json) has no Card entry.
