# Spike report: OD-02 Ready-made web components on the server

## Effort budget

- **Budget:** 3 story points
- **Spent:** 2 story points. Not tried: driving the Svelte markup and the web component renderer from one shared structure tree (structure is written once per framework below), and any real browser.

## Question

- **Owner:** OD-02
- **Decision this spike must produce:** which of OD-02's options delivers complete web component markup from a server: "Library writes the markup on the server", "Exempt web components from server rendering", or "No ready-made web components".
- **Enough evidence:** a web component's server markup, produced without a DOM from the same component definition the Svelte component uses, that has the same parts and attributes before and after the elements upgrade, stays operable through the Agent Bridge, and is styled by the same stylesheet as the Svelte output.

## Context and objective

- **Triggering upstream file or section:** `.constitution/reports/open-decisions.yaml#OD-02`; `prd/capabilities.yaml` CAP-017, CAP-018, CAP-019, CAP-041, CAP-047, CAP-049.
- **Target:** the server-to-browser handoff of a ready-made web component built on `@ui-sdk/web`: who writes the light-DOM parts and their ARIA, `id`, `data-slot` and state attributes, and whether activation changes them.
- **Archetype / surface:** Library/SDK; the Svelte and web component packages of the component library.

## Codebase baseline

- **State today:** no source code; the constitution holds the PRD only (no architecture or tech spec yet).
- **Discovered constraints:** `@ui-sdk/web` elements use light DOM and its docs expect the page author to write inner markup and initial ARIA by hand; component modules skip registration without `customElements`, so importing them on a server does nothing; `createParts` returns `undefined` classes on a server; slot `attrs` and `state` are pure and run on a server; `@ui-sdk/core/renderer` exports `attrs`, `present` and `partState` but declares "nothing here is public API"; the documented server-side reads (`partAttrs`, `partState`, `partPresent`, `checkServer`) live in `@ui-sdk/core/testing`, whose module doc says "For tests", and `checkServer` is `@experimental`.

## Decisive pilot or probe

- **Revision and environment:** `@ui-sdk/core`, `@ui-sdk/svelte`, `@ui-sdk/web` `0.1.0-beta.17`; `svelte` 5.59.2 compiled with `svelte/compiler` through a Bun build plugin; Bun 1.4.4; `happy-dom` 21.0.4 as the DOM emulator; Linux. Scratch project outside any repository, deleted after the run.
- **Public interface and command:** two ready-made components, a button (`variant`, `size`) on ui-sdk's shipped Button and a text field (`label`, `error`, `description`) composed of shipped Field, FieldLabel, Input, FieldDescription and FieldError. A framework-neutral module holds option names, the option-to-attribute mapping and the invalid rule. Svelte output came from `render()` in `svelte/server`, then `hydrate()` in the emulator. Web component output came from a pure server function that creates the core primitives (`field`, `input`, `button` from their `@ui-sdk/core/<name>` entries) with a fixed `id`, reads each part with `partAttrs` and serializes HTML; the emulator then loaded it and imported the element modules. Each page had 3 components: a button, a text field with a label only, and a text field with a label, a description and an error. The DOM was snapshotted before and after activation and diffed attribute by attribute and node by node.
- **Expected observation:** if the web component's server markup matches what the upgraded elements write, the first option holds; if the elements must build or rewrite parts on upgrade, it fails.
- **Observed result:**
  - Button choice: shipped Button. The pressed shape needs no state (CSS `:active`), and `variant` and `size` are pure presentation, so a custom primitive would only re-implement pending, disabled and link behavior. Both frameworks carried the option attributes unchanged: Svelte passed `data-variant` and `data-size` through Button's rest props; the upgraded `<ui-button>` kept them on its inner `<button>`.
  - Parts (`[data-slot]` elements) and differences between server markup and the activated DOM:

    | Component | Framework | Parts, server | Parts, activated | Differences | Changes appearance |
    | --- | --- | --- | --- | --- | --- |
    | Button | Svelte | 1 | 1 | 0 | no |
    | Text field, label only | Svelte | 3 | 3 | 1: `aria-describedby` removed from the input (it pointed at a description that never rendered) | no |
    | Text field, label + description + error | Svelte | 5 | 5 | 0 | no |
    | Button | Web components | 1 | 1 | 0 | no |
    | Text field, label only | Web components | 3 | 3 | 0 | no |
    | Text field, label + description + error | Web components | 5 | 5 | 0 | no |

    Both frameworks kept the same `<input>` node through activation. The web component page had 15 elements before and after upgrade.
  - Equivalence check: the same 3 web components written as bare markup and upgraded in the emulator produced the same tags, attributes and text as the server function on 15 of 15 component elements, with ids normalized.
  - Stale state isn't corrected: a `data-invalid` written by mistake on a valid field's label was still there after upgrade. Server markup must be exact; the upgrade doesn't repair it.
  - Same definition, public API only: yes. The server function used only public entries and no `internal/*`, `renderer` or `dist/*.js`: the primitives `button`, `field` and `input` from `@ui-sdk/core/button`, `/field` and `/input`; the instance's `part(slot, props)` and `destroy()`; and `partAttrs` from `@ui-sdk/core/testing`. Three things were missing and had to be copied by hand from documented or observed `@ui-sdk/web` behavior:
    1. An entry meant for production server rendering. `partAttrs` sits in the test entry.
    2. The web adapter's composition rules. The `<input>` inside `<ui-input>` takes the field `control` part's `id` and ARIA but `data-slot="input"`. One line merges the two parts' attributes.
    3. The tag and wrapper structure (`ui-field`, `ui-input` around `<input>`, `ui-button` around `<button>`), taken from the docs.

    One more line removes the field control's reference to a description part that isn't rendered, because `partAttrs` always includes it:

    ```ts
    const f = field({ id, name, invalid })
    const i = input({ id: `${id}-input` })
    const control = { ...partAttrs(f.part("control", {})), ...partAttrs(i.part("root", {})) }
    ```
  - `checkServer` can't be used as production markup. It ignores the `id` option (ids come from a global `server-N` counter), writes `</input>` end tags, and leaves 2 references pointing at nothing: one at `-description` when no description renders, and one at `-error` while the error's id is `-error-0`.
  - Injected behavior CSS. On web components, ui-sdk added one `<style>` in `@layer ui-sdk` on upgrade: `display: contents` for `ui-button`, `ui-input`, `ui-input-clear`, `ui-textarea` and `ui-field-set`; `display: block` for `ui-field`, `ui-field-label`, `ui-field-description`, `ui-field-error`, `ui-field-legend`, `ui-field-group` and `ui-input-group`; and `[data-slot][hidden] { display: none !important }`. Without the library stylesheet, 6 of 15 computed values changed on activation (the display of `ui-button`, `ui-input`, `ui-field`, `ui-field-label`, `ui-field-description` and `ui-field-error`). With it, 0 of 15 changed. Svelte got no injected CSS for these components and 0 of 11 values changed. So a correct first paint needs the injected CSS on web components only. A server page must carry the `display` rules for the wrapper tags in the library stylesheet, plus the `[data-slot][hidden]` rule. happy-dom ignores `@layer` blocks, so the computed-style runs unwrapped the layers. Every ui-sdk rule uses `:where()`, so the same rules win either way.
  - Agent Bridge snapshots. Each framework's page gave 4 entries with the same `component`, `label` and `actions`:

    | `component` | `label` | `actions` |
    | --- | --- | --- |
    | `button` | Save | `press` |
    | `input` | Name | `setValue`, `clear` |
    | `input` | Email | `setValue`, `clear` |
    | `field` | Email | none (shown because it has an error) |

    The web components bridge lists entries in registration order, not page order. The ready-made wrapper never appears as an entry; the bridge names ui-sdk's inner components.
  - Agent Bridge actions. In each framework, `press` ran the button's handler once and `setValue` set the field to "Ada" with `data-filled` added. That's 2 of 2 steps per framework.
  - Agent Bridge on a mixed page. With Svelte and web components in one bundle (one copy of `@ui-sdk/core`), one bridge saw 8 entries and ran 4 of 4 steps. With each framework in its own bundle (two copies), each bridge saw only its own 4, and steps on the other framework failed with `No component "Publish" on the page`.
  - Docs or types that turned out wrong or missing:
    - `springLinearEasing` and `settleTime` exist under `dist/foundation/motion/` but no entry exports them; `@ui-sdk/core/gesture` exports only `solveSpring`.
    - `solveSpring` takes the undamped period ("response") and the damping ratio, not stiffness. The conversion `response = 2π/√stiffness` isn't documented. It matched the closed-form spring with a maximum error of 2.2e-16.
    - Web `field.md` lists the control as `<input>` `[data-slot="field-control"]`, but inside `<ui-input>` it gets `data-slot="input"`. Web `input.md` puts `[data-slot="input"]` under `<ui-input>`, but the attribute lands on the inner `<input>`.
    - The field's control references a description id whether or not a description renders, so Svelte server HTML carries that dangling reference until hydration.
    - The upgrade doesn't fix stale state attributes in server markup, and the docs don't say so.
    - The server-rendering pages don't list the `display` rules a web components server page must carry.
    - The agent docs don't say one bridge covers several frameworks only when they share one copy of `@ui-sdk/core`.
    - A snapshot's field entry lists its `errors` as element ids; the messages are in `text`.
  - Unproven, because the emulator doesn't do it: painting, layout, CSS transitions and `linear()` easing, `:active` under pointer or keyboard, real custom element upgrade timing, form submission and `ElementInternals`. With children built on upgrade, happy-dom warned `<ui-button> needs an element inside it`; this may be how happy-dom times the upgrade, and wasn't checked in a browser.

## Options and trade-offs

- **Library writes the markup on the server:** 9 parts before and after activation, 0 differences, and 0 of 15 computed values changed with the library stylesheet. The Agent Bridge works in both frameworks. Costs:
  - A server renderer for each web component: 7 lines for the button and 16 for the text field.
  - Hand-copied web adapter composition rules on a beta Foundation Library. Since the upgrade doesn't repair stale attributes, the server-versus-upgraded-markup equivalence check above must run as a test on every ui-sdk upgrade.
  - The renderer is JavaScript, so a server that doesn't run JavaScript needs a pre-render step. Not tested.
- **Exempt web components from server rendering:** the server sends `<m3-text-field label="Name"></m3-text-field>` and the element builds its children on upgrade. Measured: 0 parts in the server markup and 9 after activation, 3 elements before and 15 after, 13 differences (12 elements added, and the button's text moved inside the new `<button>`). All of them change appearance, since the content appears at activation, which fails CAP-049.
- **No ready-made web components:** teams write the bare markup the docs show. Measured: 0 parts in the server markup and 9 after activation, with 29 attributes added at activation: `data-slot` ×9, `id` ×6, `data-invalid` ×5, `for` ×2, `aria-labelledby` ×2, `name` ×2, `aria-describedby` ×1, `aria-invalid` ×1 and `type` ×1. 14 of these change appearance (`data-slot` and `data-invalid`). Avoiding that means hand-writing what the first option generates. It also breaks CAP-017 and CAP-018 for one Launch Framework.
- **One stylesheet:** 24 rules in total. 22 are shared by both frameworks and select only by `data-slot`, state attributes (`data-invalid`, `data-disabled`, `data-pending`, `:active`, `:focus-visible`) and option attributes on the root (`data-variant`, `data-size`). 2 rules needed a web-component-only selector: `:where(m3-button, ui-button, ui-input) { display: contents }` and `:where(m3-text-field) { display: block }`. These wrappers carry no `data-slot`, and before upgrade they're unknown inline elements. None needed a Svelte-only selector.
- **CAP-047 risk:** ui-sdk's `data-slot` values are generic (`button`, `input`, `field`), so a stylesheet that selects only by `data-slot` also restyles any ui-sdk part the library doesn't own on the same page. It needs an attribute that only the library writes on each part. Not tested.
- **Lines of code** (non-blank, non-comment):

  | Component | Shared, framework-neutral | Svelte | Web components, server renderer | Web components, browser element |
  | --- | --- | --- | --- | --- |
  | Button | 13 | 6 | 7 | 15 |
  | Text field | 6 | 12 | 16 | 25 |
  | Common to both components | 12 (spring to `linear()`) and the stylesheet | 0 | 11 (imports, HTML serializer) | 8 (imports, helpers) |

  The browser element reads option attributes and builds its markup when the server sent none, by reusing the server renderer. Reusing it puts `@ui-sdk/core/testing` in the browser bundle. Svelte gets option changes from its own reactivity.
- **Pressed shape and spring:** both are expressible in the stylesheet alone:

  ```css
  [data-slot="button"] { transition: border-radius var(--m3-spring-default-spatial-duration) var(--m3-spring-default-spatial); }
  [data-slot="button"]:active:not([data-disabled], [data-pending]) { border-radius: var(--pressed-radius); }
  ```

  No public ui-sdk helper turns a spring into a `linear()` easing, so the spike wrote a 12-line sampler over the public `solveSpring`. For the expressive default spatial spring (damping ratio 0.8, stiffness 380) it gives 41 stops with an overshoot of 0.0152. Not proven:
  - whether a CSS transition, which restarts its easing when interrupted, carries the spring's velocity across a press that ends mid-motion;
  - whether `linear()` meets the "Baseline Widely available" browser line.

## Recommendation

- **Chosen option:** Library writes the markup on the server
- **Why it fits:**
  - It is the only option that gave complete web component markup with no change at activation (0 of 9 parts, 0 attributes, 0 of 15 computed values).
  - It keeps CAP-017 and CAP-018 in the two Launch Frameworks tested, keeps the Parts reachable as light-DOM elements (CAP-019), and passes the Agent Bridge checks (CAP-041) with the same entries as Svelte.
  - It uses public ui-sdk entries only, one of them meant only for tests.
  - The debt is bounded and testable: copied composition rules, guarded by the equivalence check; wrapper `display` rules carried by the library stylesheet; and one copy of `@ui-sdk/core` per page.
- **Rejected options:**
  - Exempt web components from server rendering: 0 parts in the server markup and 13 differences at activation, which fails CAP-049.
  - No ready-made web components: 29 attributes appear at activation, 14 of them changing appearance. It breaks CAP-017 and CAP-018 for web components and hands ARIA wiring to teams.

## Downstream impact

- **ADRs to write or update:** none exist yet. Stage 3 should record the web component server renderer, its equivalence check and its dependence on `@ui-sdk/core/testing` in one ADR.
- **Tickets unblocked:** none
- **Work still held:** none from this decision. `architecture/boundaries.yaml` can proceed.
- **Register entry closed:** OD-02, chosen option "Library writes the markup on the server".
- **Tickets to add or split:** none now. When Stage 4 plans, the scope per web component includes:
  - a pure server renderer;
  - the equivalence test against upgraded bare markup;
  - the browser element's option handling.
- **Spec edits required:** Stage 2 should add, in `architecture/boundaries.yaml`:
  - a framework-neutral definitions boundary shared by every framework package;
  - a DOM-free web component server renderer boundary;
  - a rule that a page loads one copy of `@ui-sdk/core`, so a page mixing frameworks gets one Agent Bridge (CAP-041).

  CAP-047 needs the library stylesheet scoped by an attribute that only the library writes, not by ui-sdk's generic `data-slot` values. CAP-049 holds, provided the library stylesheet carries the wrapper `display` rules and the `[data-slot][hidden]` rule.
