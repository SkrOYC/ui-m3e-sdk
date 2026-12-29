# First Tier family coverage

This companion records current coverage for all nine families. [MEW-V005](../../.constitution/evidence/MEW-V005/summary.md) reconciled the [gap summary](../reviews/first-tier-gap-summary.md) with these dispositions. See the [browser report](../reviews/browser-verification.md) for the measured native subset and remaining NFC-05 gaps.

"Closed locally" means the family record or evidence shows the case implemented and verified in the local browser projects; it does not mean the family is approved, released, or covered across the NFC-05 matrix.

## Coverage at a glance

| Family | Open or partially open gap IDs | Closed or bounded locally |
| --- | --- | --- |
| [Adaptive Navigation](#adaptive-navigation) | NAV-01 through NAV-06 are partial conditional coverage | NAV-07 is bounded to the app shell; local form, motion, modal-corner, scrolling, and value-handoff evidence |
| [Button](#button) | BUTTON-02 partial; BUTTON-03 conditional and unverified | BUTTON-01, BUTTON-04, and BUTTON-05 |
| [Card](#card) | No family-specific gap ID open; final disclosure pictures still have ambiguous hosted confirmation | CARD-01 through CARD-04 |
| [Dialog](#dialog) | DIALOG-04 open for human screen-reader proof | DIALOG-01, DIALOG-02, DIALOG-03, and DIALOG-05 locally |
| [Icon Button](#icon-button) | No family-specific gap ID open | ICON-BUTTON-01 through ICON-BUTTON-06 |
| [Loading Indicator](#loading-indicator) | LOADING-INDICATOR-03 partial for native browser proof | LOADING-INDICATOR-01, LOADING-INDICATOR-02, and LOADING-INDICATOR-04 locally or by recorded disposition |
| [Menu](#menu) | MENU-05 open; MENU-06 partial; MENU-08 open | MENU-01 through MENU-04, MENU-07, MENU-09, and MENU-10 locally or by bounded composition |
| [Switch](#switch) | No family-specific gap ID open after the MEW-P001 readiness repair | SWITCH-01 through SWITCH-06 |
| [Text Field](#text-field) | TEXT-FIELD-05 partial | TEXT-FIELD-01, TEXT-FIELD-02, TEXT-FIELD-03, TEXT-FIELD-04, TEXT-FIELD-06, and TEXT-FIELD-07 |

## Adaptive Navigation

[Review](../reviews/adaptive-navigation.md) · Disposition: `preview`. EPIC-N verified the new rail and bar forms and motion locally, while the review's conditional visual, composition, and motion questions remain open and the owner still owes the promotion review. [MEW-N003 evidence](../../.constitution/evidence/MEW-N003/summary.md#L3-L7) · [EPIC-N follow-up](../../.constitution/tasks/completed/EPIC-N-expressive-menu-navigation-dialog.yaml#L219-L221)

The rows below are conditional or optional coverage and applicability questions carried into readiness; they are not observed defects. The owner decides which are required for promotion. [NAV-04 applicability](../reviews/adaptive-navigation.md#L86)

| Gap | Current state | Source |
| --- | --- | --- |
| NAV-01 | Partially open. Standard and narrow rails have local evidence; narrow rails with long labels still need a dedicated visual case. | [NAV-01 row](../reviews/adaptive-navigation.md#L83) |
| NAV-02 | Partially open. The content-hugging expanded indicator and full-width hit area have local evidence; the expanded width override up to 360 px still needs a visual case. | [NAV-02 row](../reviews/adaptive-navigation.md#L84) |
| NAV-03 | Partially open. Standard and modal rail forms, including modal logical corners, have local evidence; a visible collapsed rail beneath the modal overlay with shared selection remains an unverified shell composition. | [NAV-03 row](../reviews/adaptive-navigation.md#L85) |
| NAV-04 | Partially open. Header FAB, current icon, count badge, and focus evidence exist; dot badge, centered destination group with header, tall-bar framework comparison, and disabled-destination applicability remain open. | [NAV-04 row](../reviews/adaptive-navigation.md#L86) |
| NAV-05 | Partially open. The medium horizontal bar has local evidence; four- to six-destination layouts need visual checks. | [NAV-05 row](../reviews/adaptive-navigation.md#L87) |
| NAV-06 | Partially open. Indicator, rail-width, responsive, and reduced-motion evidence exists; whether icon travel and shell layout movement are component motion remains to decide and verify before promotion. | [NAV-06 row](../reviews/adaptive-navigation.md#L88) |

Closed or bounded locally: NAV-07 has independent-content scrolling and value-handoff evidence; remaining scroll decoration and routing scenarios belong to the application shell. [NAV-07 row](../reviews/adaptive-navigation.md#L89)

## Button

[Review](../reviews/button.md) · Disposition: `preview`. The shared Expressive control work passed its scoped local browser evidence, but native browser text-only zoom and exact agreement with the optional rapid-input curve remain open, along with NFC-05 browser proof and owner review. [MEW-O001 pass criteria](../../.constitution/evidence/MEW-O001/manifest.yaml#L8-L11) · [EPIC-O follow-up](../../.constitution/tasks/completed/EPIC-O-expressive-controls-card-loading.yaml#L250-L255)

| Gap | Current state | Source |
| --- | --- | --- |
| BUTTON-02 | Partially open. The follow-up measured enlarged text through the public typography token, stretched narrow and expanded layouts, and contrast; browser text zoom remains unmeasured. | [Button follow-up coverage](../reviews/button.md#L52) · [EPIC-O follow-up](../../.constitution/tasks/completed/EPIC-O-expressive-controls-card-loading.yaml#L252) |
| BUTTON-03 | Open as an unverified optional comparison. Repeated presses show intermediate corners locally; Material publishes no numeric modified curve, and EPIC-O leaves exact agreement open if Material publishes its parameters. | [BUTTON-03 follow-up](../reviews/button.md#L54) · [EPIC-O follow-up](../../.constitution/tasks/completed/EPIC-O-expressive-controls-card-loading.yaml#L252) |

Closed or bounded locally:

- BUTTON-01 has square-start action and toggle coverage across sizes, styles, inverse selection, targets, and contrast. [Button follow-up coverage](../reviews/button.md#L52)
- BUTTON-04 is repaired locally: the focus ring sits on the face and follows its corner transition. [Focus repair](../reviews/button.md#L50)
- BUTTON-05 is closed as a cold fixture-readiness gap by MEW-P001, subject to the limit that the original failure did not reproduce locally. [MEW-P001 classification](../../.constitution/evidence/MEW-P001/observations.md#L7) · [not a locally observed pair](../../.constitution/evidence/MEW-P001/observations.md#L25)
- The four-engine focused run passed locally; native browser coverage remains with EPIC-Q. [Button local run](../reviews/button.md#L60)

## Card

[Review](../reviews/card.md) · Disposition: `preview`. The four original Card gaps have local passing coverage, and native browser coverage plus owner approval remain release gates. [MEW-O004 pass criteria](../../.constitution/evidence/MEW-O004/manifest.yaml#L8-L9) · [Card gate note](../reviews/card.md#L70)

| Gap | Current state | Source |
| --- | --- | --- |
| CARD-01 | Closed locally. Pointer and tap location supply the clipped ripple origin, reduced motion applies the final layer immediately, and keyboard press uses the state layer and rounded focus indicator. | [CARD-01 row](../reviews/card.md#L63) |
| CARD-02 | Closed locally. Disabled controls and links use the recorded subdued treatment and preserve native semantics. | [CARD-02 row](../reviews/card.md#L64) |
| CARD-03 | Closed locally. Standalone buttons and links own their feedback, with native disclosure and independent-link composition covered. | [CARD-03 row](../reviews/card.md#L65) |
| CARD-04 | Closed locally with an integration boundary. The collection fixture demonstrates dragged appearance, reorder, keyboard alternative, disclosure expansion, and application-owned navigation. | [CARD-04 row](../reviews/card.md#L66) |

Ambiguous proof: the final fixed-disclosure pictures have local pass evidence, including 52 scoped checks and 12 exact picture comparisons, but the family review still says the new pictures require confirmation in the next hosted run; this package does not treat that hosted confirmation as separately recorded. [Local disclosure evidence](../../.constitution/evidence/MEW-O004-disclosure/observations.md#L5) · [hosted-confirmation note](../reviews/card.md#L59)

## Dialog

[Review](../reviews/dialog.md) · Disposition: `preview`. Visual, keyboard, and browser accessibility-tree evidence passed locally, but an actual screen-reader session remains open and native mobile viewport/browser-floor evidence belongs to EPIC-Q. [MEW-N005 deferral](../../.constitution/tasks/completed/EPIC-N-expressive-menu-navigation-dialog.yaml#L198-L200) · [not_met evidence](../../.constitution/evidence/MEW-N005/manifest.yaml#L7-L8) · [DIALOG-05 row](../reviews/dialog.md#L100)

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

[Review](../reviews/icon-button.md) · Disposition: `preview`. The original six local gaps are closed in the follow-up evidence; native browser coverage remains with EPIC-Q and owner review is still required. [Icon Button local run](../reviews/icon-button.md#L61)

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
| LOADING-INDICATOR-03 | Partially open. EPIC-K repaired the local nearest-region behavior with and without CSS `@scope`. Firefox 128.0 (mainline floor, without `@scope`) and desktop Safari 27.2 passed the hosted region-motion check across all three frameworks. The remaining NFC-05 cases stay open under OD-06. | [EPIC-K repair](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L96-L99) · [no-scope test](../../conformance/cases/loading-indicator/no-scope.test.ts#L21-L27) · [motion-region assertions](../../conformance/cases/loading-indicator/motion-regions.ts#L47-L54) · [current gap row](../reviews/loading-indicator.md#L62) |

Closed or bounded locally:

- LOADING-INDICATOR-01 has proportional sizing, large-contour, embedded, overlay, pending-action, tab, and contrast evidence. [sizing and placement](../reviews/loading-indicator.md#L23-L27)
- LOADING-INDICATOR-02 has a recorded disposition: the web fidelity case is indeterminate, the existing numeric option remains for preview consumers, and MEW-S005 owns the Progress Indicator transition. [numeric disposition](../reviews/loading-indicator.md#L17)
- LOADING-INDICATOR-04 is resolved in favor of the visible official roles and pinned tokens rather than the conflicting image alternative text. [color disposition](../reviews/loading-indicator.md#L19)

## Menu

[Review](../reviews/menu.md) · Disposition: `preview`. EPIC-N closed most appearance, composition, motion, and filtering coverage locally; touch ripple, persistent scrollbar visibility, parts of MENU-06, NFC-05 browser proof, and owner review remain open. [EPIC-N Menu closeout](../../.constitution/tasks/completed/EPIC-N-expressive-menu-navigation-dialog.yaml#L195-L197) · [not_met evidence](../../.constitution/evidence/MEW-N002/manifest.yaml#L7-L8) · [remaining coverage](../reviews/menu.md#L83-L90)

| Gap | Current state | Source |
| --- | --- | --- |
| MENU-05 | Open for the touch-origin ripple and its presented-frame check. Other anchor, submenu, instant, reduced-motion, and hit-area evidence is local. The MEW-N002 route is only the generic `tasks` destination, so no numbered implementation ticket currently owns this remainder. | [MENU-05 remainder](../reviews/menu.md#L89) · [MEW-N002 deferred route](../../.constitution/tasks/completed/EPIC-N-expressive-menu-navigation-dialog.yaml#L195-L197) |
| MENU-06 | Partially open. EPIC-K repaired the initially open edge placement locally in both directions and all three frameworks, with passing evidence in four local projects. The [desktop checks](../reviews/browser-verification.md#desktop-verification-on-2026-12-29) verified compact fallback scrolling in Chrome for Testing 126, Edge 126 and Firefox 128 across both directions and all three frameworks. Desktop Safari 17.6–18.x and mobile device fallback coverage, the OD-10/OD-11/OD-12 rulings, transformed-or-contained ancestors, vertical writing modes, and additional size combinations remain open. | [EPIC-K repair](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L95) · [pass evidence](../../.constitution/evidence/MEW-K001/summary.md#L3-L7) · [corner-matrix evidence](../../.constitution/evidence/MEW-K001/summary.md#L22-L32) · [open follow-ups](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L109-L116) · [MENU-06 remainder](../reviews/menu.md#L90) |
| MENU-08 | Open for persistent scrollbar visibility on overlay-scrollbar platforms. Forced colors, long-label wrapping, keyboard scrolling, focus return, and the compact-sheet composition have local evidence. | [MENU-08 remainder](../reviews/menu.md#L91) · [MEW-N002 evidence](../../.constitution/evidence/MEW-N002/summary.md#L5-L9) |

Closed or bounded locally:

- MENU-01 and MENU-07 have label metrics, surface and selection roles, icon size, divider inset, row target, and density-padding evidence. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L3-L7) · [rendered observations](../reviews/menu.md#L73)
- MENU-02 is implemented under the owner's vibrant-color ruling and verified in standard and vibrant palettes. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L3) · [OD-08 ruling](../../.constitution/reports/open-decisions.yaml#L270-L271)
- MENU-03 has grouped and nested actions, context invocation, selected checkmark, supporting text, group label, badge, and shortcut-text evidence. [MEW-N001 evidence](../../.constitution/evidence/MEW-N001/summary.md#L5-L7)
- MENU-04 has logical-corner coverage in both directions; see the [logical corner table](README.md#logical-corner-table).
- MENU-09 is closed as a composition case: the recovered clip was inspected and the runnable combobox filters, commits, and closes. [type-to-filter evidence](../reviews/menu.md#L63) · [MEW-N002 evidence](../../.constitution/evidence/MEW-N002/summary.md#L5)
- MENU-10 is closed as a cold fixture-readiness gap by MEW-P001, subject to the stated reproduction limit. [MEW-P001 classification](../../.constitution/evidence/MEW-P001/observations.md#L7) · [not a locally observed pair](../../.constitution/evidence/MEW-P001/observations.md#L25)

## Switch

[Review](../reviews/switch.md) · Disposition: `preview`. SWITCH-01 through SWITCH-05 have local passing evidence and SWITCH-06 is closed as a readiness gap; native mobile touch, the Firefox release floor, native Safari, and owner review remain outstanding. [MEW-O003 pass criteria](../../.constitution/evidence/MEW-O003/manifest.yaml#L8-L9) · [browser coverage note](../reviews/switch.md#L41)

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
