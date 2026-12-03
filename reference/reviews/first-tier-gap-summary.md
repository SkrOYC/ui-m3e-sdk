# First Tier Expressive gap summary

MEW-J010 consolidates the nine First Tier family reviews completed on 2026-12-03. Each family remains in preview. Family records carry the dated official targets, SDK revisions, visual and motion evidence, and focused Parity results. The owner and the Stage 4 pass use these findings to decide scope before scheduling repairs. [Review method](../../.constitution/tech-spec/guidelines.md#review-material-3-expressive-fidelity) · [Readiness flow](../../.constitution/architecture/flows/judge-and-upgrade.md)

## Family dispositions

| Family | Disposition |
| --- | --- |
| [Menu](menu.md) | Preview. Missing Expressive treatments and unverified placement and state coverage. |
| [Adaptive Navigation](adaptive-navigation.md) | Preview. Missing Expressive rail, bar, and motion treatments, with integration coverage open. |
| [Button](button.md) | Preview. Focus shape differs, and the additional shape, content, and rapid-input cases need verification. |
| [Icon Button](icon-button.md) | Preview. Defaults, tooltip, selection, touch targets, and focus need attention, along with remaining state comparisons. |
| [Text Field](text-field.md) | Preview. Label motion, logical corners, visual metrics, and accessible configurations have gaps. |
| [Switch](switch.md) | Preview. Press and focus shape, drag feedback, state and motion coverage, and the Enter key proposal remain open. |
| [Card](card.md) | Preview. Press ripple and disabled treatment differ, and more states and composition scope need verification. |
| [Dialog](dialog.md) | Preview. Basic motion, region behavior, and anatomy have gaps. Alert and adaptive scope remain open. |
| [Loading Indicator](loading-indicator.md) | Preview. The default morph comparison is complete for the sampled case. Sizing, integration, numeric variant scope, and browser and color reference questions remain open. |

## Gap inventory

| Evidence | Family | Kind | Finding |
| --- | --- | --- | --- |
| [MENU-01](menu.md#gaps) | Menu | Missing coverage | Vertical standard label type, colors, icon, divider inset, and other metrics. |
| [MENU-02](menu.md#gaps) | Menu | Missing coverage | Vibrant option is absent under its provisional web scope. |
| [MENU-03](menu.md#gaps) | Menu | Missing coverage | Submenu, context invocation, selected checkmark, supporting text, group label, badge, and shortcut cases. |
| [MENU-04](menu.md#gaps) | Menu | Missing coverage | Asymmetric first and last item corners and active-submenu morph in both directions. |
| [MENU-05](menu.md#gaps) | Menu | Missing coverage | Legacy opacity, scoped reduced motion, and applicable desktop, anchor, submenu, and touch transitions. |
| [MENU-06](menu.md#initially-open-at-the-viewport-edge) | Menu | Unverified coverage | Initially open viewport-edge placement before activation. |
| [MENU-07](menu.md#gaps) | Menu | Missing coverage | Vertical density padding with reachable targets. |
| [MENU-08](menu.md#gaps) | Menu | Unverified coverage | Light, dark, and forced color states, long label scrolling, scrollbars, and compact sheet applicability. |
| [MENU-09](menu.md#gaps) | Menu | Unverified coverage | Official type-to-filter clip returned HTTP 404 on the review date. |
| [MENU-10](menu.md#gaps) | Menu | Unverified coverage | Two Chromium cases passed only after a warm-cache retry. |
| [NAV-01](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Collapsed rail uses Baseline item metrics and lacks the narrow option. |
| [NAV-02](adaptive-navigation.md#gaps) | Adaptive Navigation | Missing coverage | Expanded indicator lacks the default content-hugging treatment. |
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
| [ICON-BUTTON-01](icon-button.md#gaps) | Icon Button | Missing coverage | SDK defaults to standard while the reference specifies filled. |
| [ICON-BUTTON-02](icon-button.md#gaps) | Icon Button | Missing coverage | Accessible web tooltip affordance. |
| [ICON-BUTTON-03](icon-button.md#gaps) | Icon Button | Missing coverage | Selected icon fill or weight change. |
| [ICON-BUTTON-04](icon-button.md#gaps) | Icon Button | Unverified coverage | Remaining widths, square-start states, morphs across sizes, and contrast. |
| [ICON-BUTTON-05](icon-button.md#gaps) | Icon Button | Missing coverage | Some fine-pointer targets measure less than 48 CSS px. |
| [ICON-BUTTON-06](icon-button.md#gaps) | Icon Button | Missing coverage | Rectangular keyboard focus around the rounded face. |
| [TEXT-FIELD-01](text-field.md#gaps) | Text Field | Missing coverage | Normal label movement jumps between resting and floating positions. |
| [TEXT-FIELD-02](text-field.md#gaps) | Text Field | Missing coverage | Filled face uses an aggregate radius for its top-only corners. |
| [TEXT-FIELD-03](text-field.md#gaps) | Text Field | Missing coverage | Outlined stroke height and icon and character-count gaps differ. |
| [TEXT-FIELD-04](text-field.md#gaps) | Text Field | Missing coverage | Prefix, suffix, fixed-height text area, actionable icons, and conditional support. |
| [TEXT-FIELD-05](text-field.md#gaps) | Text Field | Missing coverage | Error announcements and descriptive character-count labeling. |
| [TEXT-FIELD-06](text-field.md#gaps) | Text Field | Unverified coverage | Scrolling, label and icon combinations, read-only and disabled states, widths, errors, and schemes. |
| [TEXT-FIELD-07](text-field.md#gaps) | Text Field | Unverified coverage | The official diagram gives a different filled enabled indicator color role from the pin and SDK. |
| [SWITCH-01](switch.md#gaps) | Switch | Missing coverage | Pressed track corners and the focus outline differ. |
| [SWITCH-02](switch.md#gaps) | Switch | Missing coverage | Touch drag cancels press feedback without handle travel or selection. |
| [SWITCH-03](switch.md#gaps) | Switch | Proposed Deviation | Retain Enter form submission and Space toggling if approved. |
| [SWITCH-04](switch.md#gaps) | Switch | Unverified coverage | Remaining states, adjacent labels, icon combinations, and color schemes. |
| [SWITCH-05](switch.md#gaps) | Switch | Unverified coverage | Spatial settling in both motion schemes and whether reduced mode retains fades. |
| [SWITCH-06](switch.md#gaps) | Switch | Unverified coverage | Chromium Web preconnection fixture readiness after a cold start. |
| [CARD-01](card.md#gaps) | Card | Missing coverage | Surface tint in place of localized pointer and touch ripple. |
| [CARD-02](card.md#gaps) | Card | Missing coverage | Disabled filled label keeps ordinary emphasis. |
| [CARD-03](card.md#gaps) | Card | Unverified coverage | Remaining interactive and disabled cases, dark states, actionable link and nested actions. |
| [CARD-04](card.md#gaps) | Card | Unverified coverage | Standalone Card scope for dragged appearance, gestures, and expansion. |
| [DIALOG-01](dialog.md#gaps) | Dialog | Missing coverage | Basic panel spatial entrance and distinct scrim exit timing. |
| [DIALOG-02](dialog.md#gaps) | Dialog | Missing coverage | Region motion settings do not govern the popup or scrim. |
| [DIALOG-03](dialog.md#gaps) | Dialog | Missing coverage | Icon, divider, fixed heading and actions during scrolling, and stacked actions. |
| [DIALOG-04](dialog.md#gaps) | Dialog | Unverified coverage | Urgent basic alert semantics and interaction. |
| [DIALOG-05](dialog.md#gaps) | Dialog | Unverified coverage | Full-screen and custom placement, long labels, large text, and acknowledgment layouts. |
| [LOADING-INDICATOR-01](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Large contour fidelity, sizing, and embedded or overlay placements. |
| [LOADING-INDICATOR-02](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Pinned numeric variant and determinate transition scope. |
| [LOADING-INDICATOR-03](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Nearest motion scope when CSS `@scope` is unavailable. MEW-H003 is a separate browser follow-up. |
| [LOADING-INDICATOR-04](loading-indicator.md#gaps) | Loading Indicator | Unverified coverage | Official contained color artwork labels and image alternative text disagree. |

## Logical corners

| Family | Finding |
| --- | --- |
| [Menu](menu.md#rendered-comparison) | Implemented surfaces and rows have uniform radii. The asymmetric first and last states and active-submenu treatment still need logical corner tokens and directional verification. |
| [Adaptive Navigation](adaptive-navigation.md#rendered-comparison) | Shipped rails are square and indicators are symmetric. The proposed modal rail’s rounded free edge needs a separate logical corner check if that form enters scope. |
| [Button](button.md#rendered-comparison) | Standalone shapes are symmetric and use four logical properties with the same radius. |
| [Icon Button](icon-button.md#rendered-comparison) | Standalone shapes are symmetric and use the shared four logical corner properties. |
| [Text Field](text-field.md#rendered-comparison) | Filled has asymmetric block-start corners. It renders correctly in both sampled directions but uses a physical shorthand. Outlined has four equal corners. |
| [Switch](switch.md#rendered-comparison) | The track and handle have equal corners, including the held track. Inline travel uses logical positioning. |
| [Card](card.md#rendered-comparison) | The variants and interactive states use one radius on all four corners. |
| [Dialog](dialog.md#rendered-comparison) | The basic popup uses four equal corners and the scrim is square. |
| [Loading Indicator](loading-indicator.md#rendered-comparison) | The optional container is round. Glyph asymmetry comes from the generated polygons. |

The logical corner obligation remains open for Menu and filled Text Field, with the modal rail check dependent on scope.

## Viewport-edge Menu observation

MEW-F005 stays open. At 280 × 280 CSS px, the initially open Menu crossed the viewport edge with JavaScript blocked in all three adapters and in both inline directions. Its bottom edge reached 552 CSS px in left-to-right layout. After activation the popup fit at y = 8 and 208 CSS px tall, while the trigger stayed at y = 220. [Menu observation](menu.md#initially-open-at-the-viewport-edge) · [Before activation](evidence/menu-edge-script-blocked.png) · [After activation](evidence/menu-edge-activated.png)

## Scope decisions

- Confirm vibrant tertiary-based Menu on the web (OD-08). Determine where the compact bottom sheet, desktop instant opening and type-to-filter belong, and which anchor and submenu transitions are applicable. [Menu review](menu.md)
- Confirm user-driven standard rail collapse and expansion at fixed width (OD-09), plus secondary destinations, modal and hidden rail, and the medium-width horizontal bar. Decide which scroll effects and destination transitions belong to the application. [Adaptive Navigation review](adaptive-navigation.md)
- Decide which Card gestures, dragged appearance, and expansion belong to the standalone family. Decide whether the Dialog includes compact full-screen entry and discard, custom placement, and urgent alert semantics. [Card review](card.md) · [Dialog review](dialog.md)
- Confirm the web scope for the pinned numeric Loading Indicator and its relationship to determinate Progress Indicator guidance. The Android pull-to-refresh example is application integration. [Loading Indicator review](loading-indicator.md)
- Resolve open motion targets where the official examples and SDK differ, including the optional repeated Button curve, Switch drag and fades, and the Dialog panel and scrim timings. [Button review](button.md) · [Switch review](switch.md) · [Dialog review](dialog.md)

## Proposed Deviation

Switch has one proposal. Retain Foundation Library Enter-to-submit behavior for Switch in forms, with Space toggling the control. The official Material guidance calls for both keys. The WAI-ARIA Authoring Practices Guide makes Enter optional. The registry remains empty pending a decision. [Switch review](switch.md#gaps) · [Deviation registry](../deviations.json)

## Reference typeface decision for Stage 1

Audit H-01 remains open. The vision names Google Sans Flex as the reference typeface. The theming guide describes the reference as the platform sans-serif, typically Roboto on Android, and the SDK defaults to device fonts. Decide what the documented reference means for CAP-050 and how it relates to app defaults and deterministic fixture fonts. [Vision](../../.constitution/prd/vision.md) · [Theming guide](../../site/src/content/docs/how-to/theming.md#set-the-typeface) · [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#h-01-the-reference-typeface-is-described-inconsistently)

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
