# First Tier Expressive gap summary

MEW-J010 consolidates the nine First Tier family reviews completed on 2026-12-03. This file preserves the original inventory and the observations and tables found nowhere else; [coverage.md](../readiness/coverage.md) is the current disposition source for all nine families, and the family reviews remain current on their own gaps. The gap inventory keeps the original 54 identifiers, families, and kinds; MENU-06 and LOADING-INDICATOR-03 are reconciled in place with later repairs, and the family dispositions below match coverage.md. Each family remains in preview. Family records carry the dated official targets, SDK revisions, visual and motion evidence, and focused Parity results. [Review method](../../.constitution/tech-spec/guidelines.md#review-material-3-expressive-fidelity) · [Readiness flow](../../.constitution/architecture/flows/judge-and-upgrade.md) · [Current coverage](../readiness/coverage.md)

## Family dispositions

| Family | Disposition |
| --- | --- |
| [Menu](menu.md) | Preview. EPIC-N closed most appearance, composition, motion, and filtering coverage locally. MENU-05 has [local touch ripple and cancellation evidence](menu.md#vertical-menu-comparison-on-2026-12-29-utc). Native mobile and human checks remain open. MENU-06 is partially open for remaining native fallback checks and the OD-10/OD-11/OD-12 rulings, transformed or contained ancestors, vertical writing modes, and additional size combinations. [MENU-08](menu.md#remaining-coverage) remains open because the Chromium 156 overlay thumb disappeared at rest. NFC-05 browser proof and owner review remain open. |
| [Adaptive Navigation](adaptive-navigation.md) | Preview. EPIC-N verified the new rail and bar forms and motion locally; NAV-01 through NAV-06 are partially open conditional visual, composition, and motion questions, NAV-07 is bounded to the app shell with local scrolling and value-handoff evidence, and the owner still owes the promotion review. |
| [Button](button.md) | Preview. BUTTON-01, BUTTON-04, and BUTTON-05 are closed locally; BUTTON-02 is partially open for native browser text-only zoom after local enlarged-text, stretched-layout, and contrast coverage, and BUTTON-03 remains an unverified optional rapid-input curve comparison. NFC-05 browser proof and owner review remain open. |
| [Icon Button](icon-button.md) | Preview. ICON-BUTTON-01 through ICON-BUTTON-06 are closed locally; native browser coverage remains with EPIC-Q and owner review is still required. |
| [Text Field](text-field.md) | Preview. TEXT-FIELD-01, TEXT-FIELD-02, TEXT-FIELD-03, TEXT-FIELD-04, TEXT-FIELD-06, and TEXT-FIELD-07 are closed locally; TEXT-FIELD-05 is partially open for actual screen-reader speech, along with NFC-05 browser proof and owner review. |
| [Switch](switch.md) | Preview. SWITCH-01 through SWITCH-05 have local passing evidence and SWITCH-06 is closed as a readiness gap by MEW-P001; native mobile touch, the Firefox release floor, native Safari, and owner review remain outstanding. |
| [Card](card.md) | Preview. CARD-01 through CARD-04 are closed locally. [Hosted CI confirmed the final disclosure pictures](card.md#L59). Native browser coverage and owner approval remain release gates. |
| [Dialog](dialog.md) | Preview. DIALOG-01, DIALOG-02, DIALOG-03, and DIALOG-05 are closed locally; DIALOG-04 remains open for human screen-reader proof, and native mobile viewport and browser-floor evidence belongs to EPIC-Q. |
| [Loading Indicator](loading-indicator.md) | Preview. LOADING-INDICATOR-01, LOADING-INDICATOR-02, and LOADING-INDICATOR-04 are closed locally or by recorded disposition; LOADING-INDICATOR-03 is partially open for native supported-browser proof under MEW-Q001 and OD-06. |

## Gap inventory

| Evidence | Family | Initial kind | Finding |
| --- | --- | --- | --- |
| [MENU-01](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | Vertical standard label type, colors, icon, divider inset, and other metrics. |
| [MENU-02](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | At review, the vibrant option was absent under its provisional web scope. |
| [MENU-03](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | Submenu, context invocation, selected checkmark, supporting text, group label, badge, and shortcut cases. |
| [MENU-04](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | Asymmetric first and last item corners and active-submenu morph in both directions. |
| [MENU-05](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | Legacy opacity, scoped reduced motion, and applicable desktop, anchor, submenu, and touch transitions. |
| [MENU-06](menu.md#initially-open-at-the-viewport-edge) | Menu | Unverified coverage | Partially open. EPIC-K repaired the initially open edge placement locally in both directions and all three frameworks. With scripts blocked at 280 × 280 CSS px every row stays reachable in all four local projects, and engines with `anchor-scope` keep the activated bounds within 1 CSS px across the corner matrix. When the popup fits on neither side of its trigger, the side changes at activation and its height changes by up to 112 CSS px (OD-12, independently reviewed in [od-12-threshold-review.md](od-12-threshold-review.md)). The [desktop checks](browser-verification.md#desktop-verification-on-2026-12-29) verified compact fallback scrolling in Chrome for Testing 126, Edge 126 and Firefox 128 across both directions and all three frameworks. Older Safari and mobile fallback coverage (OD-10), the OD-10/OD-11/OD-12 rulings, transformed or contained ancestors, vertical writing modes, and additional size combinations remain open. |
| [MENU-07](menu.md#gaps-recorded-before-epic-n) | Menu | Missing coverage | Vertical density padding with reachable targets. |
| [MENU-08](menu.md#gaps-recorded-before-epic-n) | Menu | Unverified coverage | Light, dark, and forced color states, long label scrolling, scrollbars, and compact sheet applicability. |
| [MENU-09](menu.md#gaps-recorded-before-epic-n) | Menu | Unverified coverage | Official type-to-filter clip returned HTTP 404 on the review date. |
| [MENU-10](menu.md#gaps-recorded-before-epic-n) | Menu | Unverified coverage | Two Chromium cases passed only after a warm-cache retry. |
| [NAV-01](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | At review, the collapsed rail used Baseline item metrics and lacked the narrow option. |
| [NAV-02](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | At review, the expanded indicator lacked the default content-hugging treatment. |
| [NAV-03](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Fixed-width standard collapse and expansion, secondary destinations, and modal or hidden rail. |
| [NAV-04](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Active icon, badges, rail header and alignment, optional FAB and focus appearance. |
| [NAV-05](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Medium horizontal bar alternative. |
| [NAV-06](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Indicator and responsive transitions, plus standard and modal expansion motion. |
| [NAV-07](adaptive-navigation.md#gaps) | Adaptive Navigation | Unverified coverage | Navigation with adaptive and independently scrolling content, and ownership of app-level changes. |
| [BUTTON-01](button.md#gaps) | Button | Unverified coverage | Square-start action and toggle state matrix and inverse selection morph. |
| [BUTTON-02](button.md#gaps) | Button | Unverified coverage | Toggle glyph and label choices, large text, stretched layouts, and focus contrast. |
| [BUTTON-03](button.md#gaps) | Button | Unverified coverage | Optional repeated-press web motion curve. |
| [BUTTON-04](button.md#gaps) | Button | Missing coverage | Rectangular keyboard focus around a rounded face. |
| [BUTTON-05](button.md#gaps) | Button | Unverified coverage | Cold Chromium Svelte fixture startup for density and touch. |
| [ICON-BUTTON-01](icon-button.md#gaps) | Icon Button | Missing coverage | At review, the SDK defaulted to standard while the reference specifies filled. |
| [ICON-BUTTON-02](icon-button.md#gaps) | Icon Button | Missing coverage | Accessible web tooltip affordance. |
| [ICON-BUTTON-03](icon-button.md#gaps) | Icon Button | Missing coverage | Selected icon fill or weight change. |
| [ICON-BUTTON-04](icon-button.md#gaps) | Icon Button | Unverified coverage | Remaining widths, square-start states, morphs across sizes, and contrast. |
| [ICON-BUTTON-05](icon-button.md#gaps) | Icon Button | Missing coverage | At review, some fine-pointer targets measured less than 48 CSS px. |
| [ICON-BUTTON-06](icon-button.md#gaps) | Icon Button | Missing coverage | Rectangular keyboard focus around the rounded face. |
| [TEXT-FIELD-01](text-field.md#mew-j005-gaps) | Text Field | Missing coverage | At review, normal label movement jumped between resting and floating positions. |
| [TEXT-FIELD-02](text-field.md#mew-j005-gaps) | Text Field | Missing coverage | At review, the filled face used an aggregate radius for its top-only corners. |
| [TEXT-FIELD-03](text-field.md#mew-j005-gaps) | Text Field | Missing coverage | At review, the outlined stroke height and the icon and character-count gaps differed. |
| [TEXT-FIELD-04](text-field.md#mew-j005-gaps) | Text Field | Missing coverage | Prefix, suffix, fixed-height text area, actionable icons, and conditional support. |
| [TEXT-FIELD-05](text-field.md#mew-j005-gaps) | Text Field | Missing coverage | Error announcements and descriptive character-count labeling. |
| [TEXT-FIELD-06](text-field.md#mew-j005-gaps) | Text Field | Unverified coverage | Scrolling, label and icon combinations, read-only and disabled states, widths, errors, and schemes. |
| [TEXT-FIELD-07](text-field.md#mew-j005-gaps) | Text Field | Unverified coverage | At review, the official diagram label named a different filled enabled indicator color role from the pin and SDK; the visible diagram and pinned token agree on the role. |
| [SWITCH-01](switch.md#gaps) | Switch | Missing coverage | At review, pressed track corners and the focus outline differed. |
| [SWITCH-02](switch.md#gaps) | Switch | Missing coverage | At review, touch drag cancelled press feedback without handle travel or selection. |
| [SWITCH-03](switch.md#gaps) | Switch | Proposed Deviation | The owner ruling declined the proposal: Enter and Space toggle without submitting, while the form's submit control submits and reset restores initial values. |
| [SWITCH-04](switch.md#gaps) | Switch | Unverified coverage | Remaining states, adjacent labels, icon combinations, and color schemes. |
| [SWITCH-05](switch.md#gaps) | Switch | Unverified coverage | Spatial settling in both motion schemes and whether reduced mode retains fades. |
| [SWITCH-06](switch.md#gaps) | Switch | Unverified coverage | Chromium Web preconnection fixture readiness after a cold start. |
| [CARD-01](card.md#gaps) | Card | Missing coverage | Surface tint in place of localized pointer and touch ripple. |
| [CARD-02](card.md#gaps) | Card | Missing coverage | At review, the disabled filled label kept ordinary emphasis. |
| [CARD-03](card.md#gaps) | Card | Unverified coverage | Remaining interactive and disabled cases, dark states, actionable link and nested actions. |
| [CARD-04](card.md#gaps) | Card | Unverified coverage | Standalone Card scope for dragged appearance, gestures, and expansion. |
| [DIALOG-01](dialog.md#coverage-and-open-gaps) | Dialog | Missing coverage | Basic panel spatial entrance and distinct scrim exit timing. |
| [DIALOG-02](dialog.md#coverage-and-open-gaps) | Dialog | Missing coverage | At review, region motion settings did not govern the popup or scrim. |
| [DIALOG-03](dialog.md#coverage-and-open-gaps) | Dialog | Missing coverage | Icon, divider, fixed heading and actions during scrolling, and stacked actions. |
| [DIALOG-04](dialog.md#coverage-and-open-gaps) | Dialog | Unverified coverage | Urgent basic alert semantics and interaction. |
| [DIALOG-05](dialog.md#coverage-and-open-gaps) | Dialog | Unverified coverage | Full-screen and custom placement, long labels, large text, and acknowledgment layouts. |
| [LOADING-INDICATOR-01](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Large contour fidelity, sizing, and embedded or overlay placements. |
| [LOADING-INDICATOR-02](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Pinned numeric variant and determinate transition scope. |
| [LOADING-INDICATOR-03](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Partially open. EPIC-K repaired the local nearest-region behavior with and without CSS `@scope`. The Firefox 157 preference-off test and hosted run 47173499379 for the Firefox 127.0 no-`@scope` check pass in all three frameworks. Firefox 128.0 (mainline floor, without `@scope`) and desktop Safari 27.2 passed the hosted region-motion check across all three frameworks. The remaining NFC-05 cases stay open under OD-06. [MEW-Q001](browser-verification.md) |
| [LOADING-INDICATOR-04](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | At review, official contained color artwork labels and image alternative text disagreed; the visible roles and pinned tokens are used. |

## Logical corners

The table records the original MEW-J010 corner observations from 2026-12-03; the readiness package’s [logical corner table](../readiness/README.md#logical-corner-table) holds the current states for Menu, filled Text Field, and the modal rail.

| Family | Finding |
| --- | --- |
| [Menu](menu.md#rendered-comparison) | Implemented surfaces and rows had uniform radii. The asymmetric first and last states and active-submenu treatment still needed logical corner tokens and directional verification. |
| [Adaptive Navigation](adaptive-navigation.md#rendered-comparison) | Shipped rails were square and indicators symmetric. The proposed modal rail’s rounded free edge needed a separate logical corner check if that form entered scope. |
| [Button](button.md#rendered-comparison) | Standalone shapes are symmetric and use four logical properties with the same radius. |
| [Icon Button](icon-button.md#rendered-comparison) | Standalone shapes are symmetric and use the shared four logical corner properties. |
| [Text Field](text-field.md#mew-j005-rendered-comparison) | Filled had asymmetric block-start corners. It rendered correctly in both sampled directions but used a physical shorthand. Outlined had four equal corners. |
| [Switch](switch.md#rendered-comparison) | The track and handle have equal corners, including the held track. Inline travel uses logical positioning. |
| [Card](card.md#sdk-comparison) | The variants and interactive states use one radius on all four corners. |
| [Dialog](dialog.md#rendered-comparison) | The basic popup uses four equal corners and the scrim is square. |
| [Loading Indicator](loading-indicator.md#rendered-comparison) | The optional container is round. Glyph asymmetry comes from the generated polygons. |

Menu, filled Text Field, and the modal rail are now implemented and locally verified in both inline directions; the original Menu and filled Text Field obligations are closed locally.

## Viewport-edge Menu observation

MEW-K001 repaired the placement MEW-F005 left open. Before the repair, at 280 × 280 CSS px, the initially open Menu crossed the viewport edge with JavaScript blocked in all three adapters and in both inline directions. Its bottom edge reached 552 CSS px in left-to-right layout. After activation the popup fit at y = 8 and 208 CSS px tall, while the trigger stayed at y = 220. [Before the repair, scripts blocked](evidence/menu-edge-script-blocked.png) · [Before the repair, activated](evidence/menu-edge-activated.png)

In engines with anchor positioning and `anchor-scope`, the scripts-blocked popup now anchors to its own trigger. At 280 × 280 CSS px in Chromium 156 it measures 150 × 208 CSS px at y = 8 in both states, with the trigger at y = 220. Across the corner matrix, its bounds before and after activation match within 1 CSS px in Chromium 156, Firefox 157, and WebKit 27.2. Chrome and Edge 125 to 130, Firefox before 147, and Safari before 26 lack `anchor-scope` and use the generated compact fallback (OD-10). Locally only Chromium 125 takes it, where every row stays reachable at 280 × 280, but the fallback doesn't reproduce the activated placement. Open items include the [remaining native fallback cases](browser-verification.md) (OD-10), the OD-10/OD-11/OD-12 rulings, edge placement under a transformed or contained ancestor, vertical writing modes, and additional viewport and popup size combinations. The independent review of the OD-12 threshold variant is recorded in [od-12-threshold-review.md](od-12-threshold-review.md). [Menu observation](menu.md#initially-open-at-the-viewport-edge) · [Scripts blocked, Chromium](../../conformance/cases/menu/baselines/chromium/edge-script-blocked-ltr.png) · [Activated, Chromium](../../conformance/cases/menu/baselines/chromium/edge-activated-ltr.png) · [MEW-K001 evidence](../../.constitution/evidence/MEW-K001/manifest.yaml)

## Scope decisions

MEW-J010 recorded these owner scope questions; current dispositions remain in [coverage.md](../readiness/coverage.md) and the family reviews.

- The owner ruled that the First Tier Expressive vertical Menu exposes both standard and vibrant colors with applicable contrast and state coverage (OD-08, `.constitution/reports/open-decisions.yaml`). MEW-J010 asked where the compact bottom sheet, desktop instant opening and type-to-filter belong, and which anchor and submenu transitions are applicable; EPIC-N records the compact sheet as advisory composition and field filtering as host-composed, while MENU-06 and MENU-08 carry the remaining Menu coverage. [Menu review](menu.md)
- The owner ruled that Adaptive Navigation includes user-controlled standard rail expansion and collapse at a fixed width, modal layout, secondary destinations, and the medium horizontal bar, with hidden and compact modal forms verified where they apply (OD-09, `.constitution/reports/open-decisions.yaml`). EPIC-N records the shell owning content placement, independent scrolling, scroll decoration, and destination changes; NAV-01 through NAV-06 remain partially open conditional cases and NAV-07 is bounded to the app shell. [Adaptive Navigation review](adaptive-navigation.md)
- MEW-J010 asked which Card gestures, dragged appearance, and expansion belong to the standalone family, and whether the Dialog includes compact full-screen entry and discard, custom placement, and urgent alert semantics. CARD-01 through CARD-04 and DIALOG-01, DIALOG-02, DIALOG-03, and DIALOG-05 are closed locally; DIALOG-04 remains open for human screen-reader proof and records the alert-semantics Deviation. [Card review](card.md) · [Dialog review](dialog.md)
- MEW-J010 asked to confirm the web scope for the pinned numeric Loading Indicator and its relationship to determinate Progress Indicator guidance. LOADING-INDICATOR-02 has a recorded disposition: the web fidelity case is indeterminate, the existing numeric option remains for preview consumers, and MEW-S005 owns the Progress Indicator transition; the Android pull-to-refresh example is application integration. [Loading Indicator review](loading-indicator.md)
- MEW-J010 asked to resolve open motion targets where the official examples and SDK differ, including the optional repeated Button curve, Switch drag and fades, and Dialog panel and scrim timings. Switch and Dialog motion have local evidence (SWITCH-05, DIALOG-01, DIALOG-02); the optional repeated Button curve remains open under BUTTON-03. [Button review](button.md) · [Switch review](switch.md) · [Dialog review](dialog.md)

## Proposed Deviation

MEW-J010 recorded one Switch proposal: retain Foundation Library Enter-to-submit behavior for Switch in forms, with Space toggling the control. The official Material guidance calls for both keys, while the WAI-ARIA Authoring Practices Guide makes Enter optional. The owner's M8 ruling superseded the proposal, and SWITCH-03 is closed by local behavior evidence: Enter and Space toggle without submitting, while the form's submit control submits and reset restores initial values. The deviation registry contains no Switch entry; its active Deviation is DIALOG-04 for Dialog alert semantics. [Switch review](switch.md#gaps) · [Deviation registry](../deviations.json)

## Reference typeface decision for Stage 1

[M10](../../.constitution/reports/2026-12-03-interview-tasks.md#L22) resolved the H-01 wording in `c3361cd`. [CAP-050](../../.constitution/product/capabilities.yaml#L566-L577) requires the SDK to use fonts already on the device by default and document the faces Material identifies for its examples. The theming guide distinguishes Roboto and Roboto Flex examples, Google Sans Flex branding and the platform sans-serif tokens. The SDK defaults to `sans-serif`. Deterministic fixture fonts support repeatable measurements. Expressive Type Scale verification remains a separate family check. [Vision](../../.constitution/product/vision.md#L32) · [Theming guide](../../site/src/content/docs/how-to/theming.md#set-the-typeface) · [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

The nine rendered official pages use Google Sans headings and load Google Sans Text. Component lettering, when present, appears in raster artwork or video with no attributable font metadata. Those observations establish the page chrome and the limits of the artwork evidence. Typeface-only differences are outside the gap inventory.

| Family | Official artwork and SDK fixture evidence |
| --- | --- |
| [Menu](menu.md#target-and-scope) | The art labels are rasterized. The plain fixture uses Liberation Sans. Pictures load Roboto as Fixture Roboto. |
| [Adaptive Navigation](adaptive-navigation.md#target-and-scope) | Destination labels are baked into the art. The plain fixture uses Liberation Sans and the picture fixture uses Roboto Medium as Fixture Roboto. |
| [Button](button.md#target-and-scope) | The media embed labels. The unmodified fixture uses Liberation Sans and the small picture label uses Roboto Medium as Pilot Roboto. |
| [Icon Button](icon-button.md#target-and-scope) | Tooltips are in the artwork. The fixture surface renders a supplied SVG. The separate fixture picture label uses Pilot Roboto. |
| [Text Field](text-field.md#target-and-scope) | Diagrams and videos contain raster labels. The fixture labels use Roboto Regular as Text Field Roboto. |
| [Switch](switch.md#target-and-scope) | The art has rasterized adjacent labels. The fixture exposes accessible names, uses an SVG mask for its check and reports Arial as the button family from the browser stylesheet. Chromium renders the multiplication glyph in Liberation Sans. |
| [Card](card.md#target-and-scope) | Titles and state labels are rasterized. Chromium renders the fixture’s system-ui label in Public Sans Regular. |
| [Dialog](dialog.md#target-and-scope) | Headline, body and action example labels are rasterized. Those three fixture roles use Liberation Sans. |
| [Loading Indicator](loading-indicator.md#target-and-scope) | The indicator is a glyph. The artwork’s number markers and contextual app labels are pixels, and the fixture uses accessible names without visible lettering. |
