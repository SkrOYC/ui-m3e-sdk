# First Tier family coverage

All nine families remain in preview. The [local review](../../.constitution/evidence/MEW-W001/observations.md) updates the [earlier gap inventory](../reviews/first-tier-gap-summary.md). The [browser report](../reviews/browser-verification.md#preview-verification) separates behavior, picture comparisons and outstanding NFC-05 evidence for MEW-R001.

"Closed locally" means the family record or evidence shows the case implemented and verified in the local browser projects; it does not mean the family is approved, released, or covered across the NFC-05 matrix.

## Coverage at a glance

| Family | Open or partially open gap IDs | Closed or bounded locally |
| --- | --- | --- |
| [Adaptive Navigation](#adaptive-navigation) | NAV-03, NAV-04 and NAV-06 have owner applicability questions | NAV-01 through NAV-06 have local examples. NAV-07 belongs to the app shell. |
| [Button](#button) | BUTTON-03 conditional and unverified | BUTTON-01, BUTTON-02 in Firefox 157, BUTTON-04 and BUTTON-05 |
| [Card](#card) | No family-specific gap ID open. Hosted CI confirmed the final disclosure pictures. | CARD-01 through CARD-04 |
| [Dialog](#dialog) | DIALOG-04 open for human screen-reader proof | DIALOG-01, DIALOG-02, DIALOG-03, and DIALOG-05 locally |
| [Icon Button](#icon-button) | No family-specific gap ID open | ICON-BUTTON-01 through ICON-BUTTON-06 |
| [Loading Indicator](#loading-indicator) | LOADING-INDICATOR-03 partial for native browser proof | LOADING-INDICATOR-01, LOADING-INDICATOR-02, and LOADING-INDICATOR-04 locally or by recorded disposition |
| [Menu](#menu) | MENU-06 partial and MENU-08 open | MENU-01 through MENU-05, MENU-07, MENU-09, and MENU-10 locally or by bounded composition |
| [Switch](#switch) | No family-specific gap ID open after the MEW-P001 readiness repair | SWITCH-01 through SWITCH-06 |
| [Text Field](#text-field) | TEXT-FIELD-05 partial | TEXT-FIELD-01, TEXT-FIELD-02, TEXT-FIELD-03, TEXT-FIELD-04, TEXT-FIELD-06, and TEXT-FIELD-07 |

## Adaptive Navigation

The [local review](../reviews/adaptive-navigation.md#local-preview-verification-on-2026-12-29-utc) covers Svelte, React and Web Components in both directions. The owner still decides which optional shell compositions apply.

| Gap | Current state | Source |
| --- | --- | --- |
| NAV-01 | On the 80 px rail, “Recent finds” fit on two lines. The longer “Recent searches” split a word. Check translated labels separately. | [Rail comparison](../reviews/adaptive-navigation.md#nav-01-through-nav-04) |
| NAV-02 | The 360 px override worked on standard and modal rails. A long label wrapped in constrained hosts. The 160 px case exercises a fallback below the 220–360 px range. | [Rail comparison](../reviews/adaptive-navigation.md#nav-01-through-nav-04) · [Bars and motion](../reviews/adaptive-navigation.md#nav-04-through-nav-06) |
| NAV-03 | The shell shared selection between the collapsed rail and the modal above it. Selecting Saved updated both rails and persisted on reopening. Escape restored focus. | [Rail comparison](../reviews/adaptive-navigation.md#nav-01-through-nav-04) |
| NAV-04 | The centered group below a header, dot and count badges, and 80 px tall bars have local comparisons. Disabled destinations still need an owner ruling. | [Rail comparison](../reviews/adaptive-navigation.md#nav-01-through-nav-04) · [Bars and motion](../reviews/adaptive-navigation.md#nav-04-through-nav-06) |
| NAV-05 | Four and five destinations fit the pictured bars. Six with short labels was a stress case beyond the recommended three to five. | [Bars and motion](../reviews/adaptive-navigation.md#nav-04-through-nav-06) |
| NAV-06 | Normal and reduced recordings show indicator and label changes. The shell rearranged the layout. Continuous icon travel was absent and its applicability remains open. | [Bars and motion](../reviews/adaptive-navigation.md#nav-04-through-nav-06) |

Closed or bounded locally: NAV-07 has independent-content scrolling and value-handoff evidence; remaining scroll decoration and routing scenarios belong to the application shell. [NAV-07 row](../reviews/adaptive-navigation.md#L89)

## Button

The [Button review](../reviews/button.md#button-02-text-only-zoom) adds native Firefox text-only zoom to the earlier typography token checks.

| Gap | Current state | Source |
| --- | --- | --- |
| BUTTON-02 | Verified locally in Firefox 157. Text grew from 14 to 28 CSS px at fixed 320 and 1050 px viewport widths. The icon Part stayed 20 px wide. Labels fit and click and Space worked in all 24 cases after sizing the fixture’s bookmark SVG. | [Zoom method and pictures](../reviews/button.md#button-02-text-only-zoom) |
| BUTTON-03 | Open as an unverified optional comparison. Repeated presses show intermediate corners locally; Material publishes no numeric modified curve, and EPIC-O leaves exact agreement open if Material publishes its parameters. | [BUTTON-03 follow-up](../reviews/button.md#L54) · [EPIC-O follow-up](../../.constitution/tasks/completed/EPIC-O-expressive-controls-card-loading.yaml#L252) |

Closed or bounded locally:

- BUTTON-01 has square-start action and toggle coverage across sizes, styles, inverse selection, targets, and contrast. [Button follow-up coverage](../reviews/button.md#L52)
- BUTTON-04 is repaired locally: the focus ring sits on the face and follows its corner transition. [Focus repair](../reviews/button.md#L50)
- BUTTON-05 is closed as a cold fixture-readiness gap by MEW-P001, subject to the limit that the original failure did not reproduce locally. [MEW-P001 classification](../../.constitution/evidence/MEW-P001/observations.md#L7) · [not a locally observed pair](../../.constitution/evidence/MEW-P001/observations.md#L25)

## Card

[Review](../reviews/card.md) · Disposition: `preview`. The four original Card gaps have local passing coverage, and native browser coverage plus owner approval remain release gates. [MEW-O004 pass criteria](../../.constitution/evidence/MEW-O004/manifest.yaml#L8-L9) · [Card gate note](../reviews/card.md#L70)

| Gap | Current state | Source |
| --- | --- | --- |
| CARD-01 | Closed locally. Pointer and tap location supply the clipped ripple origin, reduced motion applies the final layer immediately, and keyboard press uses the state layer and rounded focus indicator. | [CARD-01 row](../reviews/card.md#L63) |
| CARD-02 | Closed locally. Disabled controls and links use the recorded subdued treatment and preserve native semantics. | [CARD-02 row](../reviews/card.md#L64) |
| CARD-03 | Closed locally. Standalone buttons and links own their feedback, with native disclosure and independent-link composition covered. | [CARD-03 row](../reviews/card.md#L65) |
| CARD-04 | Closed locally with an integration boundary. The collection fixture demonstrates dragged appearance, reorder, keyboard alternative, disclosure expansion, and application-owned navigation. | [CARD-04 row](../reviews/card.md#L66) |

After [52 local checks](../../.constitution/evidence/MEW-O004-disclosure/observations.md#L5), [hosted CI](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051260/job/162240421370) confirmed all 12 exact disclosure picture comparisons and four SSR and adapter parity checks. [Card review](../reviews/card.md#L59)

## Dialog

The [Dialog review](../reviews/dialog.md) covers local keyboard use and the browser accessibility tree. A human screen-reader session and the remaining [native browser checks](../reviews/browser-verification.md#remaining-targets) are outstanding.

| Gap | Current state | Source |
| --- | --- | --- |
| DIALOG-04 | Open for human proof. Browser evidence covers role, name, description, modal focus, keyboard dismissal, and focus return; spoken announcements and virtual-cursor navigation still require a screen-reader session before promotion. | [DIALOG-04 row](../reviews/dialog.md#L99) · [alert browser evidence](../reviews/dialog.md#L27) |

Closed or bounded locally:

- DIALOG-01 has the spatial panel entrance, content reveal, fixed-size exit fade, and separately timed scrim. [DIALOG-01 row](../reviews/dialog.md#L96)
- DIALOG-02 has device and explicit region motion evidence, including nested regions without CSS `@scope`. [DIALOG-02 row](../reviews/dialog.md#L97)
- DIALOG-03 has hero icon, divider, scrolling body, inline and stacked actions, RTL, and 200% text evidence. [DIALOG-03 row](../reviews/dialog.md#L98)
- DIALOG-05 has full-screen, wider custom placement in both directions, nested discard, and standalone acknowledgment evidence; the host supplies trigger geometry. [DIALOG-05 row](../reviews/dialog.md#L100)
- MEW-V002 traced the WebKit React touch failure under load to the opening transition and waits for it to settle before sampling. [Original failure](../../.constitution/evidence/MEW-P001/observations.md#L20) · [MEW-V002 evidence](../../.constitution/evidence/MEW-V002/summary.md)

## Icon Button

The [Icon Button review](../reviews/icon-button.md) closes the six local gaps. Owner review and full supported-browser coverage remain open.

| Gap | Current state | Source |
| --- | --- | --- |
| ICON-BUTTON-01 | Closed locally. The description now defaults to filled, with `variant="standard"` available for the earlier appearance. | [default repair](../reviews/icon-button.md#L51) |
| ICON-BUTTON-02 | Closed locally. The composed tooltip has accessible-name and description behavior, pointer and keyboard discovery, Escape dismissal, and framework fixtures. | [tooltip coverage](../reviews/icon-button.md#L53) |
| ICON-BUTTON-03 | Closed locally. The bookmark fixture switches outlined and filled glyphs from the native pressed state while preserving the accessible name. | [glyph coverage](../reviews/icon-button.md#L51-L57) |
| ICON-BUTTON-04 | Closed locally. The cases cover sizes, widths, starting shapes, contrast, forced colors, and the four local browser projects. | [width and contrast coverage](../reviews/icon-button.md#L55-L61) |
| ICON-BUTTON-05 | Closed locally. The native control reserves at least 48 CSS px in each dimension and centers the smaller pinned face. | [target repair](../reviews/icon-button.md#L51) |
| ICON-BUTTON-06 | Closed locally. The focus ring follows the face and its corner transition. | [focus coverage](../reviews/icon-button.md#L57) |

## Loading Indicator

[Review](../reviews/loading-indicator.md) · Disposition: `preview`. Sizing, composition, color, numeric disposition, and local motion coverage are recorded; LOADING-INDICATOR-03 still needs the actual supported-browser matrix before promotion. [MEW-O005 pass criteria](../../.constitution/evidence/MEW-O005/manifest.yaml#L8-L12)

| Gap | Current state | Source |
| --- | --- | --- |
| LOADING-INDICATOR-03 | All 33 desktop sessions passed the nearest-region motion check, including Firefox 128–145 without CSS `@scope`. Android Firefox 128 differed by 172 pixels in the family picture. Full NFC-05 coverage remains open. | [Desktop results](../../.constitution/evidence/MEW-W002/observations.md#results-by-browser) · [Android comparisons](../../.constitution/evidence/MEW-W002/android.md) |

Closed or bounded locally:

- LOADING-INDICATOR-01 has proportional sizing, large-contour, embedded, overlay, pending-action, tab, and contrast evidence. [sizing and placement](../reviews/loading-indicator.md#L23-L27)
- LOADING-INDICATOR-02 has a recorded disposition: the web fidelity case is indeterminate, the existing numeric option remains for preview consumers, and MEW-S005 owns the Progress Indicator transition. [numeric disposition](../reviews/loading-indicator.md#L17)
- LOADING-INDICATOR-04 is resolved in favor of the visible official roles and pinned tokens rather than the conflicting image alternative text. [color disposition](../reviews/loading-indicator.md#L19)

## Menu

[Review](../reviews/menu.md) · Disposition: `preview`. Local checks cover touch ripple origin and cancellation. Persistent scrollbar visibility, parts of MENU-06, NFC-05 browser proof and owner review remain open. [EPIC-N Menu closeout](../../.constitution/tasks/completed/EPIC-N-expressive-menu-navigation-dialog.yaml#L195-L197) · [not_met evidence](../../.constitution/evidence/MEW-N002/manifest.yaml#L7-L8) · [remaining coverage](../reviews/menu.md#remaining-coverage)

| Gap | Current state | Source |
| --- | --- | --- |
| MENU-06 | Partial. All 33 desktop sessions reached Grid at 280 × 280. Translated, contained and vertical layouts have local samples. Tight wrappers blocked hits before activation in 48 cases. Chromium 125 overflowed in several taller layouts. On iOS 26.5 the anchored popup covered the trigger in both directions. Older desktop Safari, physical devices, applicability and OD-10 through OD-12 remain open. | [Placement](../reviews/menu.md#menu-06-placement-on-2026-12-29) · [Browser results](../reviews/browser-verification.md#preview-verification) |
| MENU-08 | Open. Material shows a persistent thumb. The overlay thumb disappeared at rest in Chromium 156, desktop Firefox 162 and the Android samples. No thumb was visible in the three desktop Safari captures. | [Local comparison](../reviews/menu.md#menu-08-scrollbar-visibility-on-2026-12-29) · [Native samples](../reviews/menu.md#native-scrollbars) |

Closed or bounded locally:

- MENU-01 and MENU-07 have label metrics, surface and selection roles, icon size, divider inset, row target, and density-padding evidence. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L3-L7) · [rendered observations](../reviews/menu.md#L73)
- MENU-02 is implemented under the owner's vibrant-color ruling and verified in standard and vibrant palettes. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L3) · [OD-08 ruling](../../.constitution/reports/open-decisions.yaml#L270-L271)
- MENU-03 has grouped and nested actions, context invocation, selected checkmark, supporting text, group label, badge, and shortcut-text evidence. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L5-L7)
- MENU-04 has logical-corner coverage in both directions; see the [logical corner table](README.md#logical-corner-table).
- MENU-05 has [desktop touch and cancellation checks](../../.constitution/evidence/MEW-Q001/visual-review.md#menu) and [reveal and focus samples](../reviews/menu.md#reveal-and-focus). Physical device and owner review remain open.
- MENU-09 is closed as a composition case: the recovered clip was inspected and the runnable combobox filters, commits, and closes. [type-to-filter evidence](../reviews/menu.md#L63) · [MEW-N002 evidence](../../.constitution/evidence/MEW-N002/summary.md#L5)
- MENU-10 is closed as a cold fixture-readiness gap by MEW-P001, subject to the stated reproduction limit. [MEW-P001 classification](../../.constitution/evidence/MEW-P001/observations.md#L7) · [not a locally observed pair](../../.constitution/evidence/MEW-P001/observations.md#L25)

## Switch

The [Switch review](../reviews/switch.md) covers the local cases. Desktop sessions exercised Notifications. The [Android Chrome comparison](../../.constitution/evidence/MEW-W002/android.md) differed inside the thumb. Mobile touch, full browser coverage and owner review remain open.

| Gap | Current state | Source |
| --- | --- | --- |
| SWITCH-01 | Closed locally. The track retains its capsule through press and the focus outline follows the track, including forced colors. | [SWITCH-01 row](../reviews/switch.md#L19) |
| SWITCH-02 | Closed locally. The handle follows horizontal cursor and touch travel, release commits across the midpoint, and cancellation restores the endpoint. | [SWITCH-02 row](../reviews/switch.md#L20) |
| SWITCH-03 | Closed by owner ruling and local behavior evidence: Enter and Space toggle without submitting, while the form's submit control submits and reset restores initial values. | [SWITCH-03 row](../reviews/switch.md#L21) · [deviation note](../reviews/switch.md#L44) |
| SWITCH-04 | Closed locally for states, adjacent labels, icon combinations, color schemes, and forced colors. | [SWITCH-04 row](../reviews/switch.md#L22) |
| SWITCH-05 | Closed locally. Expressive and Standard motion, spatial settling, device and region reduction, and the short state-layer fade have evidence. | [SWITCH-05 motion](../reviews/switch.md#L30-L32) |
| SWITCH-06 | Closed as a cold fixture-readiness gap by MEW-P001, subject to the stated reproduction limit. | [MEW-P001 classification](../../.constitution/evidence/MEW-P001/observations.md#L7) · [not a locally observed pair](../../.constitution/evidence/MEW-P001/observations.md#L25) |

## Text Field

[Review](../reviews/text-field.md) · Disposition: `preview`. The EPIC-O coverage pass is local, but actual screen-reader speech remains open, along with NFC-05 browser proof and owner review. [MEW-O002 pass criteria](../../.constitution/evidence/MEW-O002/manifest.yaml#L8-L12)

| Gap | Current state | Source |
| --- | --- | --- |
| TEXT-FIELD-05 | Partially open. Browser checks cover the persistent alert, error references, authored descriptions, and labeled localized count; actual screen-reader speech for replacement errors remains open. | [TEXT-FIELD-05 row](../reviews/text-field.md#L48) · [EPIC-O follow-up](../../.constitution/tasks/completed/EPIC-O-expressive-controls-card-loading.yaml#L253) |

Closed or bounded locally:

- TEXT-FIELD-01 has intermediate normal label motion and immediate reduced-motion evidence in all three frameworks. [TEXT-FIELD-01 row](../reviews/text-field.md#L45)
- TEXT-FIELD-02 is closed locally by MEW-P004: the filled container uses logical corner longhands, and the unchanged LTR and RTL conformance case reads `4px, 4px, 0px, 0px` through logical properties. [coverage row](../reviews/text-field.md#L46) · [logical corners](../../packages/core/css/components/text-field.css#L321-L351) · [corner readings](../../conformance/cases/text-field/expressive.test.ts#L146-L165) · [MEW-P004 evidence manifest](../../.constitution/evidence/MEW-P004/manifest.yaml#L9)
- TEXT-FIELD-03 has the 56 px outline box and reference spacing measurements. [TEXT-FIELD-03 row](../reviews/text-field.md#L46) · [current picture comparison](../reviews/text-field.md#L37)
- TEXT-FIELD-04 has affixes, labeled actions, focus-only support, fixed-height text areas, native scrolling, reset, and pre/post-activation values. [TEXT-FIELD-04 row](../reviews/text-field.md#L47)
- TEXT-FIELD-06 has long and adjacent labels, scrolling, icon positions, read-only and disabled states, color measurements, and cross-adapter visual comparisons. [TEXT-FIELD-06 row](../reviews/text-field.md#L49)
- TEXT-FIELD-07 is resolved: the native diagram and pinned token agree on the enabled filled rule despite the written label conflict. [TEXT-FIELD-07 row](../reviews/text-field.md#L50) · [color-source analysis](../reviews/text-field.md#L19)
