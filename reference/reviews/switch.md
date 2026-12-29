# Switch Expressive review

Switch remains in preview. The MEW-O003 review extends the 2026-12-03 pilot at revision `a4bd88f824f53518ee521fc68face56c6653c65d`. [Pilot state comparison](evidence/switch-states.png) · [Pilot motion frames](evidence/switch-motion.png)

## Target and scope

The rendered Material Switch pages were reviewed on 2026-12-04. Switch is an immediate binary setting. The single size uses a 52 × 32 CSS px capsule track and a 2 CSS px unselected outline. The handle measures 16 CSS px when unselected without an icon, 24 CSS px when selected or unselected with an icon, and 28 CSS px when pressed. The circular state layer measures 40 CSS px, each icon measures 16 CSS px, and the minimum target is 48 CSS px. The track keeps its capsule in the pressed measurements, and the state diagrams show a rounded focus ring around the track. [Overview](https://m3.material.io/components/switch/overview) · [Specs](https://m3.material.io/components/switch/specs)

Material shows switches without icons, with a selected icon, and with icons in both selections. Compare both selections in enabled, hover, focus, press, and disabled states in light and dark. The SDK also supports an unselected-only icon. Material uses an adjacent setting label in on-surface and optional supporting text in on-surface-variant. The standalone Switch keeps its shape across Width Ranges. Stacked settings and density are application composition. [Specs](https://m3.material.io/components/switch/specs) · [Guidelines](https://m3.material.io/components/switch/guidelines)

Material shows hold and enlargement for touch and cursor contact, and enlargement on touch drag. It requires Enter and Space on a focused Switch. The motion examples show Expressive and Standard spatial springs paired with a fast effects spring. The reference has no web gesture threshold, release algorithm, or reduced-motion example. The SDK uses the Foundation Library’s pointer threshold and the nearest endpoint at horizontal release. The SDK motion decision governs reduced motion. [Accessibility](https://m3.material.io/components/switch/accessibility) · [Material motion](https://m3.material.io/styles/motion/overview/how-it-works) · [Motion decision](../../.constitution/tech-spec/adrs/ADR-0005-motion-and-shape.md)

Numeric values come from Compose Material3 1.5.0 at AndroidX `919e948eaa351c590e7e6fc89d4014fad7a6e78c`. The reviewed adapters use the Foundation Library 0.1.0-beta.17. [Source inventory and checksums](../values/generated/sources.json) · [Generated Switch values](../../packages/core/css/components/switch.generated.css) · [Stack pins](../../.constitution/tech-spec/stack.yaml) · [Touch reference](../supplement.json)

## Rendered comparison

| Case | Observation |
| --- | --- |
| SWITCH-01 | Both selections retain the capsule through press. The keyboard focus outline follows the track in both selections, including forced colors. Each 52 × 48 CSS px target has one keyboard focus stop. |
| SWITCH-02 | The pressed handle expands and follows horizontal cursor and touch travel. The checked state changes on release across the midpoint. Escape and pointer cancellation return the control to its selected endpoint. RTL reverses physical travel. |
| SWITCH-03 | Enter and Space toggle the focused Switch without submitting. Save settings submits the selected value. Reset settings restores the initial checked values. [Owner ruling](../../.constitution/reports/2026-12-03-interview-tasks.md#owner-rulings) |
| SWITCH-04 | The enabled and disabled renders cover both selections and both icon positions. When only the selected glyph is provided for `icons="both"`, the off handle measures 16 CSS px. With an unselected glyph, it measures 24 CSS px. Adjacent labels activate the control and supporting text supplies its accessible description. The rendered labels, support, and disabled icons were inspected in light, dark, and forced colors. |

[Switch fixtures and tests](../../conformance/cases/switch/switch.test.ts) · [Chromium picture](../../conformance/cases/switch/baselines/chromium/densities-and-optional-icons.png)

## Motion

On 2026-12-04, the four Guidelines clips were sampled at 16 frames per second (fps), except clip 2 at 24 fps. The ranges were 0 to 3.100 s, 0 to 3.117 s, 0 to 5.000 s, and 0 to 10.900 s in page order. The off handle enlarges before selection changes. Clip 2 shows the larger handle around 0.683 s and a selected check by 1.000 s. The Expressive and Standard examples in the motion guide were sampled at 24 fps from 0.900 s to 1.400 s. Both show intermediate handle position and tint. Around 1.150 s, Expressive travels past the resting endpoint while Standard arrives without a comparable overshoot. [Guidelines](https://m3.material.io/components/switch/guidelines) · [Material motion](https://m3.material.io/styles/motion/overview/how-it-works)

SWITCH-05 passes the local motion comparison. The Svelte, React, and web fixtures were recorded in Expressive, Standard, device-reduced, and region-reduced modes. Both normal modes show intermediate press size, handle position, and track tint at 24 fps. A prepared Theme selected Standard inside the existing motion region. The computed spatial durations are 408 ms for Expressive and 271 ms for Standard. Expressive reached about 38 CSS px from the track start before settling at 36 CSS px. Standard reached 36 CSS px to the nearest pixel. The track retained its capsule while the handle changed size. [Switch preset tokens](../../packages/core/css/base.generated.css) · [Switch styles](../../packages/core/css/components/switch.css)

With device or region reduced motion, the held width, selection position, and base colors reach their resulting values immediately. The handle's state layer retains a short opacity fade using the pinned fast effects duration of about 183 ms. The native checked state and form value update immediately in every mode. Touch emulation in Chromium shows a 28 CSS px held handle tracking horizontally while the setting stays off. Release selects it, cancellation preserves the setting, and a vertical gesture scrolls the page. [Motion decision](../../.constitution/tech-spec/adrs/ADR-0005-motion-and-shape.md) · [Switch fixture](../../conformance/cases/switch/switch.test.ts)

## Browser coverage

The focused Switch suite passed 96 cases across Playwright Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2. Final form checks for all three adapters and Svelte and React drag checks passed across those engines and Chromium 125.0.6422.141. The new baseline passed all 12 adapter and browser comparisons. With the earlier baseline as the comparison, the pixel change is confined to the old 24 × 24 CSS px unselected-handle box in the missing-glyph specimen. Forced-colors captures show system colors for the selected and disabled states. The common forced-colors outline marks unfocused targets, and the visible keyboard focus outline follows the track. [Switch test cases](../../conformance/cases/switch/switch.test.ts) · [Picture matcher](../../conformance/cases/text-field/family-pictures.test.ts)

## Gaps

- **SWITCH-06 · Cold fixture startup.** The pilot missed the Chromium Web readiness marker before reaching the preconnection assertion. The M3 run reached and passed it. MEW-P001 closed the fixture-readiness gap. The original failure did not reproduce locally. [Cold-start findings](../readiness/README.md#cold-start-findings)
- Native mobile touch, the Firefox release floor, and native Safari remain part of the browser gate in EPIC-Q. The inspected touch interactions use Chromium’s touch input emulation. [Browser decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)
- The official examples use rasterized adjacent text. The site uses Google Sans headings and loads Google Sans Text, but the examples provide no lettering metadata. [M10 and CAP-050](first-tier-gap-summary.md#reference-typeface-decision-for-stage-1) distinguish fixture fonts from documented Material typefaces. [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

The [Deviation registry](../deviations.json) contains no approved Switch entry. The M8 ruling supersedes the pilot’s Enter proposal.
