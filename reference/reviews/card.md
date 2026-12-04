# Card Expressive review

Reviewed the rendered Material 3 Cards pages on December 4, 2026 UTC for MEW-O004. Card remains in preview.

## Target and scope

The reference shows elevated, filled, and outlined surfaces and their hover, focus, press, drag, and disabled states in light and dark. Elevation separates the elevated card from the background. The filled card uses surface container highest, and the outlined card pairs surface with outline variant. Press shows a circular, clipped layer, and disabled text has subdued emphasis. The only required part is the content-sized container. The measurement example uses symmetric 12-unit corners, start-aligned labels, and 16-unit inline padding. The application lays out optional media, headings, dividers, and independent controls. [Overview](https://m3.material.io/components/cards/overview) · [Specs](https://m3.material.io/components/cards/specs) · [Guidelines](https://m3.material.io/components/cards/guidelines)

A directly actionable Card exposes a native button for an action or a native link for navigation. Buttons use Enter and Space, and links use Enter with the browser's navigation, modifier, and context menu behavior. A static Card preserves its contents' own roles and focus order. The application can use a static Card for independent actions, such as a disclosure and a link. It can choose a detail route, a disclosure, or a hero transform into a detail view, and it owns the destination, content, focus, and transform. The collection owns reorder and swipe outcomes, a single-pointer alternative, layout, stacking, and adaptive presentation. It can mark the Card root with `data-ui-m3e-card-dragged` to apply the dragged elevation and tint. [Material accessibility guidance](https://m3.material.io/components/cards/accessibility) · [Material behavior guidance](https://m3.material.io/components/cards/guidelines#behavior) · [WAI-ARIA Link Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/)

Compose Material3 1.5.0 at AndroidX `919e948eaa351c590e7e6fc89d4014fad7a6e78c` supplies the Card surface, elevation, and outline values and the system state and motion values. The Card tokens omit a disabled content opacity. The foreground and background pixels in all six state diagram panels match 38% on-surface text, so Card uses the pinned filled Button disabled label opacity. The six diagrams also show a 6-pixel focus ring stroke and 4-pixel gap at 2× artwork scale. Card uses its 3 CSS px ring and a generated 2 CSS px gap fallback. Inactive user interface components are exempt from minimum text contrast. Forced colors use the system's `GrayText` for disabled content. [Card state diagrams](https://m3.material.io/components/cards/specs) · [Source inventory](../values/generated/sources.json) · [Generated Card values](../../packages/core/css/components/card.generated.css) · [WCAG contrast exception](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html#success-criterion)

Official headings use Google Sans, and the page also loads Google Sans Text. The state diagram and video labels are baked into the media. The prior review found no exact font declaration for that artwork. Pictures use the fixture's deterministic Roboto sample and the SDK inherits the caller's font. [Picture capture](../../conformance/cases/text-field/family-pictures.ts) · [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

## Reference motion

The Accessibility cursor clip shows the ripple originate near the pointer and cross the card in the frames at 1.833–2.000 s. The touch clip marks the tap point, and the Specs diagrams corroborate the clipped overlay. The keyboard clip moves the focus ring from the collection to individual cards. The Guidelines hero clip grows the card into a screen with album-specific controls and content at 1.183–1.367 s. The swipe clip exposes an application favorite action. The pickup clip lifts an item in front of its peers at 2.650–3.250 s, and the Accessibility reorder clip shows a separate single-pointer action panel that moves the item.

| Official clip | Reviewed range | Frames per second |
| --- | --- | --: |
| [Touch tap](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuonrmp-GM3-Components-Cards-Accessibility-1-v01%203.21.14%E2%80%AFPM.mp4?alt=media) | 0.750–1.350 s | 24 |
| [Cursor hover and click](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuoolew-GM3-Components-Cards-Accessibility-2-v01%203.24.03%E2%80%AFPM.mp4?alt=media) | 1.800–2.850 s | 24 |
| [Keyboard navigation](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwuop9fg-GM3-Components-Cards-Accessibility-3-v01.mp4?alt=media) | 1.250–7.000 s | 8 |
| [Album hero expansion](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwunn86t-GM3-Components-Cards-Guidelines-6-v01.mp4?alt=media) | 0–3.000 s | 16 |
| [Swipe action](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwumypwh-GM3-Components-Cards-Guidelines-9-1-v01.mp4?alt=media) | 0–3.000 s | 12 |
| [Collection pickup](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwun0601-GM3-Components-Cards-Guidelines-10-1-v01.mp4?alt=media) | 0–5.000 s | 12 |
| [Single-pointer reorder](<https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fm3%2Fimages%2Fm6gok77f-Components-Cards-Accessibility-1-v01%20(1).mp4?alt=media>) | 0–7.450 s | 8 |

The [December 3, 2026 SDK motion samples](evidence/card-motion.png) and [historical Chromium fixture](../../conformance/cases/card/baselines/chromium/variants-and-states.png) record the previous full-surface press tint and disabled label emphasis.

## SDK comparison

Chromium stills from the Svelte fixture show rest, hover, keyboard focus, pointer press, drag, and disabled treatments across the three variants in both schemes. The outlined border remains `#CAC4D0` in light and `#49454F` in dark when focused in the web artwork. Both colors are the artwork's outline variant role. The pinned Compose `OutlinedCardTokens.FocusOutlineColor` points to on-surface. The web fallback uses `--md-sys-color-outline-variant`, and a Theme can still set `--md-outlined-card-focus-outline-color`. [Outlined state diagram](https://m3.material.io/components/cards/specs#outlined-card) · [Pinned component tokens](../values/generated/comp-tokens.json) · [Chromium picture](../../conformance/cases/card/baselines/chromium/expressive-variants-and-states.png)

The recordings show the light Svelte ripple growing across the elevated Card between 1.360 and 1.480 s, then fading from 1.720 to 1.800 s. The dark React ripple follows the same path across the outlined Card between 1.640 and 1.760 s. Touch taps on the dark web component begin from different points at 1.080 and 1.440 s. In the device-reduced run, the filled tint applies across the surface by the first pressed frame at 1.360 s. It fades after release from 1.760 to 1.880 s. The browser confirmed a 250 ms expansion in normal motion, zero expansion duration in reduced motion, and a 150 ms release fade. The recordings precede the static disabled elevated fill adjustment. [Card styles](../../packages/core/css/components/card.css) · [Motion decision](../../.constitution/tech-spec/adrs/ADR-0005-motion-and-shape.md)

| SDK Chromium recording                  | Sampled range | Frames per second |
| --------------------------------------- | ------------- | ----------------: |
| Svelte light pointer and keyboard       | 0–3.200 s     |                24 |
| React dark pointer and keyboard         | 0–3.480 s     |                24 |
| Web component dark touch                | 0–2.640 s     |                24 |
| Web component dark device-reduced       | 0–3.240 s     |                24 |
| Web component collection and disclosure | 0–3.280 s     |                12 |

The collection recording shows the second album lift from 1.000 s, move to the first place at 1.560 s, and settle before the credits disclosure opens at 2.000 s. Chromium's accessibility tree identifies the whole-card and nested anchors as separate links. It exposes the unavailable link as disabled without a URL. The credits disclosure reports collapsed before activation and expanded after activation. [Collection fixture](../../conformance/cases/card/client.ts) · [Expressive Card conformance](../../conformance/cases/card/expressive.test.ts)

The final affected run passed 60 checks in Svelte, React, and web components across Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2, and Chromium 125.0.6422.141. This includes 12 exact picture comparisons and 12 light and dark disabled and dragged checks. The earlier full Card run passed 140 checks before the disabled elevated fill adjustment. [Card conformance](../../conformance/cases/card/card.test.ts) · [Expressive cases](../../conformance/cases/card/expressive.test.ts) · [Picture comparison](../../conformance/cases/text-field/family-pictures.test.ts)

## Gaps

- **CARD-01.** The pointer or tap location supplies the origin of the clipped circular layer. Reduced motion applies the final layer immediately and keeps the release fade. A keyboard button press uses the state layer and a rounded focus indicator. [Card press behavior](../../packages/core/src/behaviors/card/press.ts) · [Expressive Card conformance](../../conformance/cases/card/expressive.test.ts)
- **CARD-02.** Disabled controls use subdued inherited text color and preserve the variant's surface and outline treatment. Disabled links retain their announced role and disabled state, omit the destination, and leave the tab order. [Card styles](../../packages/core/css/components/card.css) · [Expressive Card conformance](../../conformance/cases/card/expressive.test.ts)
- **CARD-03.** Standalone buttons and links own their surface feedback. The static example contains a native disclosure and an independent link. `href` selects the native link for Svelte, React, and web components. [Expressive Card conformance](../../conformance/cases/card/expressive.test.ts)
- **CARD-04.** The collection fixture applies the dragged marker to its moving card and reorders the real list. Its separate button performs the same move by tap or keyboard. The static Card reveals extra content through the nested disclosure, and the whole-card anchor navigates to the app's detail target. [Collection fixture](../../conformance/cases/card/client.ts) · [Expressive Card conformance](../../conformance/cases/card/expressive.test.ts)

The disabled elevated fill in the web artwork measures `#F7F2FA` in light and `#1D1B20` in dark. Both values match surface container low. The artwork's surrounding surface measures `#F7F2FA` in light and `#141218` in dark. The pinned Compose Card uses the surface role for its disabled elevated fill. The SDK uses `--md-sys-color-surface-container-low` for the web fallback and retains the `--md-elevated-card-disabled-container-color` Theme override. [Elevated state diagram](https://m3.material.io/components/cards/specs#elevated-card) · [Pinned Compose disabled colors](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Card.kt#L526-L542)

Native browser coverage and owner approval remain release gates. [Browser verification decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

The [Deviation registry](../deviations.json) has no Card entry.
