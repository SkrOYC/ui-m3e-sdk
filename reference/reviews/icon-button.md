# Icon Button Expressive review

Reviewed the mutable official pages at 04:25:11 UTC on 2026-12-03 and the SDK at revision `a4bd88f824f53518ee521fc68face56c6653c65d` (MEW-J004). Icon Button remains in preview.

## Target and scope

The May 2025 Expressive update covers standalone action and binary toggle variants, with filled, tonal, outlined and standard color styles. It defines round and square shapes, five sizes from extra small through extra large, and narrow, default and wide faces. The specification lists filled, small, round and default width as the defaults. Compare enabled, disabled, hover, focus and press for both variants, and selected and unselected for toggles. Both shapes use the same pressed corner at a given size. Selection inverts the resting shape and fills the icon or increases its weight. [Overview](https://m3.material.io/components/icon-buttons/overview) · [Specs](https://m3.material.io/components/icon-buttons/specs)

The web cases include a meaningful accessible name, keyboard activation, a hover tooltip describing the action, 3:1 icon contrast, and a 48 × 48 CSS px target. Density is an opt-in layout setting. The icon is centered with no visible text label. Toolbars and cards place the same standalone form at each width. Interactions where adjacent controls morph together belong to Button Group. [Guidelines](https://m3.material.io/components/icon-buttons/guidelines) · [Accessibility](https://m3.material.io/components/icon-buttons/accessibility)

The numeric reference is Compose Material3 1.5.0 at AndroidX `919e948eaa351c590e7e6fc89d4014fad7a6e78c`. The generated stylesheet uses the five size token sets, the four color token sets and the `IconButtonDefaults.kt` width mapping. The adapters use the Foundation Library 0.1.0-beta.17. [Source inventory and checksums](../values/generated/sources.json) · [Generated Icon Button stylesheet](../../packages/core/css/components/icon-button.generated.css) · [Stack pins](../../.constitution/tech-spec/stack.yaml) · [Touch reference](../supplement.json)

Official page headings use Google Sans and the page loads Google Sans Text. The reference artwork does not expose its tooltip lettering as text or name its font. The SDK uses a supplied SVG glyph in the reviewed controls. The visible label beside the toggle belongs to the fixture, outside the button. The fixture's picture stylesheet loads Roboto under the alias `Pilot Roboto`. Icon Button itself renders no text or text font for this case. [Svelte fixture](../../conformance/fixtures/pilot.svelte) · [Picture font stylesheet](../../conformance/fixtures/pilot-pictures.css) · [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

## Rendered comparison

| Case | Observation |
| --- | --- |
| Style and state | The ordinary visual matrix shows all four action colors and selected toggles for each size. A standard action shows a glyph on a transparent face. A standard toggle retains its plus path on activation. Selection changes from neutral to primary and the visible state layer becomes squarer. The public default is standard. The official configuration table specifies filled as the default. |
| Sizing and width | The default, named `uniform` by the SDK, measures 32, 40, 56, 96 and 136 CSS px across the five sizes. The icon boxes measure 20, 24, 24, 32 and 40 CSS px. The registered web fixture accepts the three width options on square-start toggles. For extra small through extra large, measured narrow/uniform/wide widths are 28/32/40, 32/40/52, 48/56/72, 64/96/128 and 104/136/184 CSS px. A small narrow toggle starts with 12 CSS px corners, presses toward 8 CSS px and rounds upon selection. [SDK width and selected shape](evidence/icon-button-widths.png) |
| Accessible name and tooltip | The fixture provides an `aria-label` or `aria-labelledby` for ordinary icon controls and reports unnamed examples. The web pilot action showed no tooltip, title or accessible description after 950 ms of hover. |
| Direction and corners | The face uses equal logical inline padding and four logical corner properties with the same radius. There is no asymmetric standalone icon shape requiring a separate corner token. |

[Icon Button description](../../packages/core/src/descriptions/icon-button/description.ts) · [Shared surface stylesheet](../../packages/core/css/components/button-surface.css) · [Pilot cases](../../conformance/fixtures/pilot-cases.ts)

### Motion

I retrieved six [Guidelines](https://m3.material.io/components/icon-buttons/guidelines) clips at 04:25:35 UTC on 2026-12-03 and inspected them from 0 s at 16 frames per second (fps). In page order their inspected boundaries were 6.983333, 5.133333, 6.833333, 4.116667, 4.866667 and 6.033333 s. Clips 1 and 2 show grouped controls and list-row placement. Clip 3 shows a round hover layer and an action tooltip at 3.433 s, then a square layer and filled heart by 4.117 s. The tonal star develops its light square face at 1.933 s in clip 4 and has a filled star by 2.050 s. Clip 5 shows the state layer on an action that opens a menu, and clip 6 shows the bookmark fill after selection. The page provides no reduced-motion target.

I sampled the Svelte fixture recordings `icon-button-normal.webm` and `icon-button-reduced.webm` from 0 s to 4.360 s and 3.960 s, respectively, at 24 fps. In normal motion, the standard toggle shows a changing corner on the press layer in the frames around 1.520 to 1.600 s. The plus shades from neutral to primary just after release around 1.880 s and keeps its SVG shape. Device-reduced motion skips the radius interpolation during press and release. Computed styles show the same immediate held and selected geometry for the explicit reduced region. The normal keyboard run toggles selection with Space. [SDK motion frames, normal on the first row and device reduced on the second](evidence/icon-button-motion.png) · [Motion decision](../../.constitution/tech-spec/adrs/ADR-0005-motion-and-shape.md)

### Parity

I built the conformance workspace in devenv and ran the shared pilot test files in Chromium, Firefox and WebKit. The first run passed 176 cases. One Chromium Svelte case lost its execution context to navigation during the density and touch check. It passed in an isolated Chromium rerun with one worker and the existing Vite dependency cache. The covered Icon Button Parity cases span Svelte, React and web components. They include shared pictures, default-width size geometry, colors, Parts and accessibility-tree equivalence, accessible-name checks, pointer and keyboard motion, agent behavior, and coarse-pointer reach at scaled densities. The Button record tracks the fixture reliability gap. [Button pilot run](button.md#parity) · [Pilot behavior](../../conformance/tests/pilot-buttons.test.ts) · [Pilot gates](../../conformance/tests/pilot-gates.test.ts) · [Pilot pictures](../../conformance/tests/pilot-pictures.test.ts)

## Gaps

- **ICON-BUTTON-01 · Missing coverage.** The zero-option control uses standard. Align or formally decide the default color treatment against the filled default in the official configuration table.
- **ICON-BUTTON-02 · Missing coverage.** The standalone Icon Button provides no ready-made action tooltip, and the hover fixture supplies none. Verify an accessible web tooltip, including keyboard discovery and dismissal, against the official example.
- **ICON-BUTTON-03 · Missing coverage.** The ordinary toggle fixture keeps the same SVG path. The shipped surface has no selected-glyph or selected-weight treatment for supplied icons. Exercise the reference outlined-to-filled or heavier selection treatment through the public adapters.
- **ICON-BUTTON-04 · Unverified coverage.** Compare the remaining cross-adapter narrow and wide cases, square-start action and toggle states, and both starting shapes' morph across sizes. Verify contrast of the enabled, selected and focus states in light, dark and forced colors.
- **ICON-BUTTON-05 · Missing coverage.** Small desktop fine-pointer targets can measure less than the web guidance's 48 CSS px minimum. The pilot's automated target check establishes coarse-pointer reach. Resolve how to preserve the smaller visible faces and meet the stated web target across pointer modes.
- **ICON-BUTTON-06 · Missing coverage.** The keyboard focus outline is rectangular while the visible face uses rounded corners. The official focus ring follows the face. The same shared stylesheet controls Button focus.

The [Deviation registry](../deviations.json) contains no Icon Button entry. This review proposes no Deviation.
