---
id: ADR-0006
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-28-interview-architecture.md, date: "2026-11-28", note: "C13 and C19; OD-02 closed by SPK-MEW-OD002" }
---
# ADR-0006 Component descriptions and adapters

## Context

One description per component is the source of everything that must be identical (C13), and each Launch Framework gets a small hand-written adapter (C19).

## Decision

- A description is a typed module in `core` with the fields in `contracts/component-surface.md`.
- Adapter option types are checked against the description, so a Parity break fails compilation. Component descriptions supply the reference documentation and the Status Table. Shared cross-framework checks use the description contract. Authors write the fixtures and diagnostic catalog separately.
- Behavior for a Material-only component is written once with the Foundation Library's primitive definition, which also declares its agent actions.
- The Svelte and React adapters render Foundation Library parts and pass the marker and option attributes; they carry no styles.
- The web adapter has a pure server function per component that writes complete, escaped light-DOM markup, including a form control's name, and an element that adopts that markup. The same function produces markup ahead of time.
- Before repair or implementation, record the applicable Expressive target in the family review. Use shared options and Parts to expose the applicable cases with Parity. Include standard and vibrant Menu colors and the documented user-controlled Adaptive Navigation layouts. The family scope rulings are in [OD-08 and OD-09](../../reports/open-decisions.yaml).
- Verify an initially open Menu at the viewport edge before activation, with scripts blocked, in both inline directions. Preserve reachable content and compare with its activated placement. The placement mechanism follows the evidence of the repair. [First Tier Menu observation](../../../reference/reviews/menu.md#initially-open-at-the-viewport-edge)
- Where the engine supports `anchor-scope` and self-relative `anchor()` insets, initially open Menu content is fixed and anchored to its own trigger before activation. The trigger sets `anchor-name`, the Menu root sets `anchor-scope`, and named `@position-try` rules reproduce the Foundation Library's start-aligned shift. Engines that support `stretch` or `-webkit-fill-available` block sizing get a capped list of five entries, because Chromium tries at most five fallbacks. The anchored path requires `anchor-scope`; without it, a shared anchor name can resolve another Menu's trigger. Recorded as built in the merged EPIC-K code (pull request #15) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03. This addition is assumed and isn't covered by the settled evidence of this ADR. [Menu stylesheet](../../../packages/core/css/components/menu.css)
- Interim behavior, assumed until the owner rules on each decision:
  - [OD-10](../../reports/open-decisions.yaml): where the anchored path is unsupported, the Menu generator writes a fallback into `menu.generated.css`. The content sits below its trigger, and in a viewport in the compact width range and at most 320 CSS px tall it is fixed near the block-end and inline-end viewport edges. The 320 CSS px cap has no pinned source. [Menu generator](../../../tools/generators/descriptions/menu/generate-css.ts)
  - [OD-11](../../reports/open-decisions.yaml): inside the anchored path, activated (popover) Menu content sets `position-try: none !important`. This avoids a Chromium 156 renderer crash and overrides the Foundation Library's inline `flip-y` fallback.
  - [OD-12](../../reports/open-decisions.yaml): the reviewed try lists stay. When the Menu fits on neither side of its trigger, the side it takes before activation can differ from the activated side; the Menu review records this as a known limit.
- Enter and Space toggle a focused Switch, including inside a form. Verify that the submit control, reset, and submitted value work as expected. M8 cites Material's guidance to use `alertdialog` for basic web Dialogs. Under the DIALOG-04 exception for CAP-056, ordinary tasks use `dialog` and explicit urgent alerts use `alertdialog`. Verify keyboard and screen-reader behavior and route an observed conflict under CAP-056. [Owner ruling](../../reports/2026-12-03-interview-tasks.md#owner-rulings)

## Alternatives considered

- **Opus and Codex designs** converged. Opus added the compile-time Parity check, which is adopted.
- Generated adapters: rejected by C19. Shadow DOM: Parts must stay reachable.

## Consequences

Assumed until observed:

- The typed-module form and the compile-time check are the designers' choices, not rulings.
- The server function reads part attributes through the Foundation Library's testing entry, to be reported upstream (ruling A32). When an element fills in its own markup, that entry also reaches the browser.
- The React adapter stays as small as the Svelte one.

### Observed implementation

The [documentation generator](../../../tools/docs/generate.ts) reads exported descriptions for package and site references and the Status Table. The [shared Parity checks](../../../conformance/tests/pilot-parity.test.ts) check Button and Icon Button behavior against the description contract across the Launch Frameworks. The [fixture modules](../../../conformance/cases/) and [diagnostic catalog](../../../packages/core/src/diagnostics/catalog.ts) are authored separately.

EPIC-K exercised the compact fallback in Chromium 125 both natively and with anchor positioning disabled. [MEW-Q001](../../evidence/MEW-Q001/observations.md#integrated-desktop-verification) verified it in Chrome for Testing 126, Edge 126 and Firefox 128.0. Older Safari, mobile devices, transformed or contained ancestors and vertical writing modes remain open. The [threshold review](../../../reference/reviews/od-12-threshold-review.md) extended the height and zoom measurements. The variant left the last row unreachable at CSS zoom 1.5. The [Chromium reproduction](../../../reference/reviews/od-11-chromium-repro/) and review inform OD-11 and OD-12. Both interims remain in effect.

### Menu and Button observations from [EPIC-Q](../../reports/2026-12-29-reconciliation.yaml)

- The [Menu generator](../../../tools/generators/descriptions/menu/generate-css.ts) emits item height, vertical margin and checkmark and arrow contours. With the [generated dimensions](../../../packages/core/css/components/menu.generated.css), [single-line items in the Chromium 156 Web fixture](../../evidence/MEW-Q001/visual-review.md) painted a 44 CSS px state surface inside a 48 CSS px touch target. The unanchored absolute popup limits the inner list’s maximum block size to the dynamic viewport block size minus two 48 CSS px margins. The compact fixed fallback retains its 320 CSS px height limit.
- The [Menu stylesheet](../../../packages/core/css/components/menu.css) reserves room for one minimum-width child only on an activated parent popover with submenus. Nested content uses the Foundation Library's available width less a group inset for rounding. Initially open top-level panels skip corner transitions before activation to preserve wheel scrolling. Submenu and reopening motion remain. In forced colors, the stylesheet applies `CanvasText` to the checkmark and submenu arrow only when the browser supports `forced-color-adjust: preserve-parent-color`.
- The adapters share a [local touch binding](../../../packages/core/src/descriptions/menu/press.ts). Cancellation clears feedback and reduced motion skips expansion. The [Web press helper](../../../packages/web/src/menu/index.ts) survives the first close independently of the one-time adoption marker.
- In forced colors, [Button and Icon Button](../../../packages/core/css/components/button-surface.css) suppress the duplicate host outline and retain the edge and keyboard ring on the visible surface. Label and icon Parts inherit its color adjustment. Button Group retains its system focus color. The [pixel check](../../../conformance/tests/button-pixels.ts) samples the selected glyph and surrounding surface.

### First Tier preview behavior

- Menu exposes standard and vibrant treatments, instant and animated opening, and button and context invocation. The adapters share typed groups and nested items. [Menu description](../../../packages/core/src/descriptions/menu/description.ts) · [Menu review](../../../reference/reviews/menu.md)
- Adaptive Navigation exposes fixed and responsive layouts. Applications compose the modal rail inside a named native dialog and own the dialog lifecycle, destination content, and scroll decoration. [Navigation description](../../../packages/core/src/descriptions/navigation/description.ts) · [Adaptive Navigation review](../../../reference/reviews/adaptive-navigation.md)
- Dialog exposes basic, alert, and adaptive forms. Foundation Alert Dialog supplies focus and dismissal. When the scroll body holds the alert message, it supplies the accessible description. Under DIALOG-04 (CAP-056), ordinary and adaptive tasks retain `dialog` and explicit alerts use `alertdialog`. MEW-P003 prepared the [review checklists](../../../reference/readiness/owner-checklists.md). Human screen-reader verification and approval remain pending. The existing intake supplement supplies the official header, action bar, and custom-placement dimensions. [Dialog review](../../../reference/reviews/dialog.md) · [Published deviation](../../../reference/deviations.json) · [Intake supplement](../../../reference/supplement.json)
- The web Menu and Dialog adapters bind their server-open adoption helpers to the owning Foundation root, including inside a shadow root. Both helpers are hidden, and the Dialog helper is inert. [Menu adoption check](../../../conformance/cases/menu/web-fill.test.ts) · [Dialog adoption check](../../../conformance/cases/dialog/web-fill.test.ts)
- Button and Icon Button center the pinned visual face and shape-following focus ring within the native hit target. Icon Button defaults to filled. Preview applications can specify `standard` to keep their previous appearance. [Button review](../../../reference/reviews/button.md) · [Icon Button review](../../../reference/reviews/icon-button.md)
- Text Field exposes affixes, a named character count, validation announcements, and a fixed-height native text area. React and Svelte expose the additive `TextAreaProps` type and retain the single-line `TextFieldProps` interfaces. Switch shares pointer drag and Enter behavior through the Foundation Switch controller. The native control owns the submitted value and reset. [Text Field review](../../../reference/reviews/text-field.md) · [Switch review](../../../reference/reviews/switch.md)
- A Card with `href` uses a native anchor. Applications can request the dragged appearance and own collection gestures and expansion. [Card review](../../../reference/reviews/card.md)
