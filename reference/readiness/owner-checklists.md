# First Tier owner review checklists

These checklists are blank inputs for the human promotion review required by NFC-01 and the release rule; checking them here would not constitute approval. Use one Launch Framework pass per family, then repeat anything family-specific that the review marks as framework-sensitive. Record the browser, browser version, assistive technology, fixture URL, date, and evidence location beside the checklist or in the promotion record. [NFC-01 meter](../../.constitution/product/constraints.yaml#L4-L10) · [release evidence rule](../../.constitution/tech-spec/guidelines.md#L151)

`{framework}` is `svelte`, `react`, or `web` in the fixture routes below. The routes assume the conformance fixture server is running; use the linked fixture and conformance sources to confirm the exact case controls.

## Adaptive Navigation

- Fixture page: `/cases/navigation/{framework}?scenario=standard`, `/cases/navigation/{framework}?scenario=modal`, and `/cases/navigation/{framework}?scenario=medium` (the medium bar; view it narrower than 600 CSS px); fixture sources [Svelte](../../conformance/cases/navigation/fixture.svelte), [React](../../conformance/cases/navigation/fixture-react.tsx), and [server routing](../../conformance/cases/navigation/server.ts).
- Material references: [Navigation rail specifications](https://m3.material.io/components/navigation-rail/specs), [Navigation rail guidelines](https://m3.material.io/components/navigation-rail/guidelines), [Navigation bar specifications](https://m3.material.io/components/navigation-bar/specs), and [Navigation bar guidelines](https://m3.material.io/components/navigation-bar/guidelines); the family review records the dated examples and follow-up cases. [Review](../reviews/adaptive-navigation.md)
- Conformance: [Expressive cases](../../conformance/cases/navigation/expressive.test.ts), [picture cases](../../conformance/cases/navigation/pictures.test.ts), and [Web fill cases](../../conformance/cases/navigation/web-fill.test.ts).

- [ ] Appearance: compare collapsed and expanded rails, medium bar, badges, labels, widths, modal presentation, forced colors, LTR, and RTL against the Material references and review notes.
- [ ] Motion: inspect indicator, width, adaptive-layout, and reduced-motion transitions, including intermediate frames and independently scrolling content.
- [ ] Keyboard: verify destination activation, focus visibility, modal focus containment and return, secondary destinations, and reading order.
- [ ] Screen reader: verify navigation landmarks, destination names, current destination, badge counts, modal naming, and behavior while browsing and interacting.

## Button

- Fixture page: `/fixtures/buttons-{framework}`; fixture sources [Svelte](../../conformance/fixtures/pilot.svelte), [React](../../conformance/fixtures/pilot-react.tsx), [Web](../../conformance/fixtures/pilot-web.ts), and [route test](../../conformance/tests/expressive-buttons.test.ts#L15-L23).
- Material references: [Button specifications](https://m3.material.io/components/buttons/specs) and [Button guidelines](https://m3.material.io/components/buttons/guidelines); the family review records square-start, contrast, stretched-layout, enlarged-text, and rapid-press evidence. [Review](../reviews/button.md)
- Conformance: [shared Button and Icon Button Expressive cases](../../conformance/tests/expressive-buttons.test.ts) and [release-gate cases](../../conformance/tests/pilot-gates.test.ts).

- [ ] Appearance: compare styles, sizes, shapes, inverse selection, square-start paired actions, stretched layouts, enlarged text, contrast, and forced colors.
- [ ] Motion: inspect shape interpolation, repeated presses, state layers, focus-ring shape following, and reduced-motion behavior.
- [ ] Keyboard: verify activation, focus order and visibility, toggles, disabled controls, and paired-action traversal.
- [ ] Screen reader: verify names, roles, pressed states, disabled states, and announcements during activation.

## Card

- Fixture page: `/cases/card/{framework}`; fixture sources [Svelte](../../conformance/cases/card/fixture.svelte), [React](../../conformance/cases/card/fixture-react.tsx), and [server routing](../../conformance/cases/card/server.ts).
- Material references: [Card specifications](https://m3.material.io/components/cards/specs) and [Card guidelines](https://m3.material.io/components/cards/guidelines); the family review records ripple origin, disabled, nested-action, disclosure, drag, and collection evidence. [Review](../reviews/card.md)
- Conformance: [Expressive cases](../../conformance/cases/card/expressive.test.ts) and [behavior cases](../../conformance/cases/card/card.test.ts).

- [ ] Appearance: compare elevated, filled, outlined, disabled, nested-link, disclosure, dragged, reordered, and collection presentations.
- [ ] Motion: inspect ripple origin and clipping, keyboard press feedback, disclosure expansion, drag movement, and reduced-motion substitutions.
- [ ] Keyboard: verify card and nested-control focus order, disclosure Enter behavior, keyboard reorder alternative, and focus visibility.
- [ ] Screen reader: verify card structure, nested link and button names, disclosure state, reorder feedback, and collection semantics.

## Dialog

- Fixture page: `/cases/dialog/{framework}`, with `?case=scroll-alert` and `?case=editor` for the alert and adaptive compositions; fixture sources [Svelte](../../conformance/cases/dialog/fixture.svelte), [React](../../conformance/cases/dialog/fixture-react.tsx), and [server routing](../../conformance/cases/dialog/server.ts).
- Material references: [Dialog specifications](https://m3.material.io/components/dialogs/specs) and [Dialog guidelines](https://m3.material.io/components/dialogs/guidelines); the family review records ordinary and urgent semantics, adaptive forms, scroll behavior, and the DIALOG-04 Deviation. [Review](../reviews/dialog.md) · [DIALOG-04 Deviation](../deviations.json#L4-L11)
- Conformance: [Expressive cases](../../conformance/cases/dialog/expressive.test.ts), [release-gate cases](../../conformance/cases/dialog/release-gates.test.ts), and [picture cases](../../conformance/cases/dialog/pictures.test.ts).

- [ ] Appearance: compare basic, scrollable, hero, adaptive, full-screen, urgent, acknowledgment, discard, RTL, 200% text, and nested presentations.
- [ ] Motion: inspect spatial entry, content reveal, stationary reduced-motion entry, exit fade, scrim timing, adaptive entry geometry, and intermediate frames.
- [ ] Keyboard: verify initial focus, Tab cycle, Escape dismissal where applicable, action-row reach, scroll keyboard use, nested discard flow, and focus return.
- [ ] Screen reader: verify dialog and alertdialog roles, names, descriptions, urgent interruption and discard announcements, virtual-cursor navigation, modal confinement, and focus return; this is outstanding human proof, not completed evidence. [DIALOG-04 proof gap](../reviews/dialog.md#L99)

## Icon Button

- Fixture page: `/fixtures/buttons-{framework}` and `/fixtures/buttons-{framework}?tooltip`; fixture sources [Svelte](../../conformance/fixtures/pilot.svelte), [React](../../conformance/fixtures/pilot-react.tsx), [Web](../../conformance/fixtures/pilot-web.ts), and [tooltip route test](../../conformance/tests/expressive-buttons.test.ts#L371-L373).
- Material references: [Icon button specifications](https://m3.material.io/components/icon-buttons/specs) and [Icon button guidelines](https://m3.material.io/components/icon-buttons/guidelines); the family review records shape, width, glyph, target, focus, contrast, and tooltip evidence. [Review](../reviews/icon-button.md)
- Conformance: [shared Button and Icon Button Expressive cases](../../conformance/tests/expressive-buttons.test.ts).

- [ ] Appearance: compare standard and filled variants, toggle states, glyph changes, narrow/standard/wide shapes, sizes, contrast, and forced colors.
- [ ] Motion: inspect shape interpolation, state layers, focus-ring shape following, tooltip appearance and dismissal, and reduced-motion behavior.
- [ ] Keyboard: verify activation, pressed state toggling, focus visibility, tooltip keyboard discovery, and Escape dismissal.
- [ ] Screen reader: verify button names, pressed states, tooltip relationships, and no loss of the accessible name when glyphs change.

## Loading Indicator

- Fixture page: `/cases/loading-indicator/{framework}` and `/cases/loading-indicator/{framework}?compositions`; fixture sources [Svelte](../../conformance/cases/loading-indicator/fixture.svelte), [React](../../conformance/cases/loading-indicator/fixture-react.tsx), and [server routing](../../conformance/cases/loading-indicator/server.ts).
- Material references: [Loading indicator specifications](https://m3.material.io/components/loading-indicator/specs) and [Loading indicator guidelines](https://m3.material.io/components/loading-indicator/guidelines); the family review records shape, color, numeric disposition, sizing, composition, and motion-region evidence. [Review](../reviews/loading-indicator.md)
- Conformance: [behavior cases](../../conformance/cases/loading-indicator/loading-indicator.test.ts), [composition cases](../../conformance/cases/loading-indicator/compositions.test.ts), [release-gate cases](../../conformance/cases/loading-indicator/release-gates.test.ts), and [no-`@scope` cases](../../conformance/cases/loading-indicator/no-scope.test.ts).

- [ ] Appearance: compare contained and uncontained forms, sizes, contours, colors, forced colors, embedded placements, overlays, pending actions, and tabs.
- [ ] Motion: inspect morph continuity, junctions, loop seam, rotation direction, reduced fade, finite transition end, and nearest-region overrides with and without CSS `@scope`.
- [ ] Keyboard: verify that placement inside or near controls does not disturb focus order, action activation, or focus visibility.
- [ ] Screen reader: verify progressbar naming and value behavior where exposed, numeric compatibility, and that purely visual placement remains understandable in context.

## Menu

- Fixture page: `/cases/menu/{framework}?case=expressive`; fixture sources [Svelte](../../conformance/cases/menu/fixture.svelte), [React](../../conformance/cases/menu/fixture-react.tsx), and [server routing](../../conformance/cases/menu/server.ts).
- Material references: [Menu specifications](https://m3.material.io/components/menus/specs) and [Menu guidelines](https://m3.material.io/components/menus/guidelines); the family review records standard and vibrant palettes, grouped and nested actions, filtering, placement, motion, touch ripple and the remaining scrollbar checks. [Review](../reviews/menu.md)
- Conformance: [Expressive cases](../../conformance/cases/menu/expressive.test.ts), [lifecycle cases](../../conformance/cases/menu/menu.test.ts), [edge-placement cases](../../conformance/cases/menu/edge-placement.test.ts), and [no-anchor cases](../../conformance/cases/menu/no-anchor.test.ts).

- [ ] Appearance: compare standard and vibrant palettes, groups, nested actions, supporting text, badges, shortcuts, long labels, compact sheet, forced colors, LTR, and RTL. Check thumb visibility during scrolling and at rest against the [classic and overlay samples](../../.constitution/evidence/MEW-Q001/visual-review.md#menu).
- [ ] Motion: inspect anchor reveal, flip direction, instant mode, reduced motion, submenu opacity, stable action hit area, and touch ripple origin and clipping on a device. Check that canceled and disabled touches do not change selection.
- [ ] Keyboard: verify open and close, arrows, Home/End, type-to-filter composition, submenu traversal, scrolling, Escape, context invocation, and focus return.
- [ ] Screen reader: verify menu and menuitem semantics, group labels, disabled and selected states, submenu relationships, filtering outcomes, and invocation announcements.

## Switch

- Fixture page: `/cases/switch/{framework}`; fixture sources [Svelte](../../conformance/cases/switch/fixture.svelte), [React](../../conformance/cases/switch/fixture-react.tsx), and [server routing](../../conformance/cases/switch/server.ts).
- Material references: [Switch specifications](https://m3.material.io/components/switch/specs) and [Switch guidelines](https://m3.material.io/components/switch/guidelines); the family review records track shape, drag travel, form keys, states, density, and motion evidence. [Review](../reviews/switch.md)
- Conformance: [Switch behavior and motion cases](../../conformance/cases/switch/switch.test.ts).

- [ ] Appearance: compare selected and unselected states, icons, labels, color schemes, forced colors, density, focus, disabled, and pressed track shape.
- [ ] Motion: inspect thumb travel, spatial settling, Expressive and Standard timing, cancellation, and device/region reduced-motion behavior.
- [ ] Keyboard: verify Enter and Space behavior, form submission and reset boundaries, focus visibility, and repeated activation.
- [ ] Screen reader: verify switch role, name, checked state, disabled state, and announcements after pointer, touch, and keyboard changes.

## Text Field

- Fixture page: `/cases/text-field/{framework}` and `/cases/text-field/{framework}?probe=expressive`; fixture sources [Svelte](../../conformance/cases/text-field/fixture.svelte), [React](../../conformance/cases/text-field/fixture.tsx), and [server routing](../../conformance/cases/text-field/server.ts).
- Material references: [Text field specifications](https://m3.material.io/components/text-fields/specs) and [Text field guidelines](https://m3.material.io/components/text-fields/guidelines); the family review records label motion, corners, spacing, actions, text areas, accessibility, color, and density evidence. [Review](../reviews/text-field.md)
- Conformance: [Expressive cases](../../conformance/cases/text-field/expressive.test.ts), [accessibility behavior cases](../../conformance/cases/text-field/text-field.test.ts), [SSR state cases](../../conformance/cases/text-field/ssr-states.test.ts), [family release cases](../../conformance/cases/text-field/family-release.test.ts), and [picture cases](../../conformance/cases/text-field/family-pictures.test.ts).

- [ ] Appearance: compare filled and outlined forms, floating labels, corners in LTR and RTL, affixes, actions, error/supporting text, counters, multiline areas, read-only/disabled states, contrast, forced colors, and density.
- [ ] Motion: inspect normal and reduced label motion, focus/caret transitions, supporting-text replacement, and intermediate frames.
- [ ] Keyboard: verify input editing, action reach, scrolling, reset behavior, focus visibility, and multiline keyboard behavior.
- [ ] Screen reader: verify labels, required and invalid state, error and supporting-text replacement speech, count descriptions, action labels, and focus movement; replacement-error speech is outstanding human proof. [TEXT-FIELD-05 proof gap](../reviews/text-field.md#L48)
