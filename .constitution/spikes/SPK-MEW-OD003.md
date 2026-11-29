# Spike report: OD-03 Styles in real browsers

## Effort budget

- **Budget:** 3 story points
- **Spent:** 3 story points. Not run: Firefox 125 and WebKit 17.4, because no source for them fits this spike's rules (see "Oldest browsers" below).

## Question

- **Owner:** OD-03
- **Decision this spike must produce:** whether the library's styles sit "Outside any layer, every selector starting with the library marker" or "In a declared layer".
- **Enough evidence:** for each real engine, how many of the library's declared properties on the button and text field Parts lose to common host styles under each option, and what a team must write to override one property on purpose.

## Context and objective

- **Triggering upstream file or section:** `.constitution/reports/open-decisions.yaml#OD-03`; `architecture/risks.md` risks 1, 3, 8, 9, and 10; `architecture/containers.md` rules on the marker, Device Preferences in styles, and wrapper display rules; `prd/capabilities.yaml` CAP-020, CAP-031, CAP-047, CAP-049, and CAP-071.
- **Target:** the cascade position of the library stylesheet, plus first paint, element upgrade, native forms, press motion, and Device Preferences without script, all in real browser engines.
- **Archetype / surface:** Library/SDK; BND-04 Appearance and BND-05 Building Blocks, shared by the Svelte and web component packages.

## Codebase baseline

- **State today:** no source code. SPK-MEW-OD002 measured the same two components only in happy-dom.
- **Discovered constraints:**
  - ui-sdk's `web.css` and the behavior CSS it injects on upgrade sit in `@layer ui-sdk` and select `[data-slot=…]`.
  - The Parts are different elements per framework. Svelte renders `<button>`, `<div>`, `<label>`, `<input>`, `<p>` (description), and `<div>` (error). Web components render `<button>`, `<ui-field>`, `<ui-field-label>`, `<input>`, `<ui-field-description>`, and `<ui-field-error>`. Element-type host rules for `label` and `p` reach Svelte Parts only.
  - Published host styles: Tailwind CSS 3.4.19 preflight and Bootstrap 5.3.9 reboot are unlayered. Tailwind CSS 4.3.5 puts preflight in `@layer base` and utilities in `@layer utilities`.
  - Compatibility data from MDN (not measured here): `light-dark()` shipped in Chrome 123, Firefox 120, and Safari 17.5; `linear()` easing in Chrome 113, Firefox 112, and Safari 17.2.

## Decisive pilot or probe

- **Revision and environment:** `@ui-sdk/core`, `@ui-sdk/svelte`, `@ui-sdk/web` `0.1.0-beta.17`; `svelte` 5.59.2; `vite` 8.4.0 with `@sveltejs/vite-plugin-svelte` 7.3.2, development build so ui-sdk's development warnings were on (a control `<ui-button>` with nothing inside warned in every browser). Playwright Test 1.64.1 drove Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2 from the repository's devenv, and Chromium 125.0.6422.141 from nixpkgs `nixos-24.05` revision `c24bf950` through `executablePath`. Node 24, Linux, headless, 800 by 600 viewport. Scratch project outside any repository, deleted after the run.
- **Public interface and command:**
  - Components: a filled medium button, a text field with a label, and a text field with a label, a description, and an error, inside a native form. Svelte pages came from `render()` in `svelte/server`, then `hydrate()`. Web component pages came from a server function over the core primitives and `partAttrs`, then the element modules upgraded them. Every Part carries `data-m3="<component>[-<part>]"`.
  - Stylesheets, same rules three ways: "unlayered" (marker-first selectors; option and state qualifiers add specificity, like `[data-m3="button"][data-variant="filled"]`); "unlayered, flat" (qualifiers inside `:where()`, so every rule is one attribute selector); "layered" (the unlayered rules inside `@layer m3`, preceded by `@layer ui-sdk, m3;`). The stylesheet declares 208 properties on the 9 Parts of a page: button 52, each input 41, each text field root 12, each label 13, description 12, and error 12.
  - Measures: computed values of every declared property compared against the same page with no host styles; Playwright screenshots compared pixel by pixel; a `MutationObserver` installed before the bundle ran; native submit and reset; `getAnimations()` on the button. "Script blocked" means bundle requests aborted, or JavaScript disabled where noted.
  - Command: `pnpm exec playwright test` for the three current engines and again for Chromium 125. Every run passed.
- **Expected observation:** if common resets beat the layered stylesheet and not the unlayered one, the first option holds. If neither loses, the layered option's easier overrides decide.
- **Observed result:**
  - Library properties that lose to host styles, of 208 declared. Identical in all four browsers. "Before" and "after" give where the host stylesheet loads relative to the library.

    | Host styles | Unlayered | Unlayered, flat | Layered (Svelte / web) |
    | --- | --- | --- | --- |
    | Tailwind 3 preflight, before or after | 0 | 0 | 42 / 42 |
    | Bootstrap 5 reboot, before | 0 | 0 | 9 / 8 |
    | Bootstrap 5 reboot, after | 1 | 1 | 9 / 8 |
    | `@ui-sdk/core/web.css`, before or after | 0 | 0 | 0 / 0 |
    | Tailwind 4 preflight in `@layer base`, before | 0 | 0 | 0 / 0 |
    | Tailwind 4 preflight in `@layer base`, after | 0 | 0 | 58 / 58 |
    | `.scope button, .scope input, .scope label` (specificity 0,1,1), either order | 23 / 21 | 23 / 21 | 23 / 21 |

    - The one unlayered loss is the button's `appearance`, to Bootstrap's `[type=button]`, which has the marker's specificity and comes later.
    - Layered losses: Tailwind 3 took 18 of the button's 52 (background, text color, border style and color, font, and corner radius) and 12 of each input's 41. Bootstrap took the button's `appearance`, four corner radii, `font-family`, `font-size`, and `line-height`, plus the Svelte description's `margin-bottom` through `p`. Tailwind 4 loaded after the library won because the library declared `m3` first, so the host's `base` layer came later.
  - Overriding the filled button's container color with one host rule (3 lines: selector, one declaration, closing brace), class on the Part. Identical in all four browsers and both frameworks. "yes / no" is before / after the library.

    | Host rule | Unlayered | Unlayered, flat | Layered |
    | --- | --- | --- | --- |
    | `.brand { background-color: … }` | no / no | no / yes | yes / yes |
    | `[data-m3="button"].brand` | no / yes | yes / yes | yes / yes |
    | `[data-m3="button"][data-variant].brand` | yes / yes | yes / yes | yes / yes |
    | `.brand { --m3-button-container-color: … }` | yes / yes | yes / yes | yes / yes |
    | Tailwind 4 `@layer utilities { .brand {…} }` | no / no | no / no | no / yes |
    | Same, host declares `@layer theme, base, ui-sdk, m3, components, utilities;` | no / no | no / no | yes / yes |

    A single unlayered class doesn't work under the unlayered stylesheet, and works under the flat one only when it loads after the library.
  - First paint and activation. Identical in all four browsers; the Svelte rows are the same with either stylesheet or none.

    | Page | Parts, script off / activated | Computed values changed | Differing pixels, of 480,000 | Native `<input>` and `<button>` kept | Mutations | Console warnings |
    | --- | --- | --- | --- | --- | --- | --- |
    | Svelte | 9 / 9 | 0 of 180 | 0 | 3 of 3 | 1 | 0 |
    | Web components, either stylesheet | 9 / 9 | 0 of 300 | 0 | 3 of 3 | 7, net 0 | 0 |
    | Web components, no library stylesheet | 9 / 9 | 21 of 300 | 9,575 to 13,457 | 3 of 3 | 7, net 0 | 0 |

    - The screenshot with JavaScript disabled matched the activated one (0 differing pixels) on every page with a library stylesheet.
    - Svelte's 1 mutation removes `aria-describedby` from the name input. It pointed at a description that never rendered, as in OD-02.
    - Web components' 7 mutations: `for` on each `<ui-field-label>` changes to `ui-sdk-field-N-control` and back (4), and `aria-describedby` is rewritten 3 times to its original value. The final markup equals the server markup.
    - Wrapper elements before upgrade, with the library stylesheet: `m3-button`, `ui-button`, and `ui-input` are `contents`; `m3-text-field` and `ui-field-label` are `block`; `ui-field` is `flex`. Upgrade changes none. Without the library stylesheet, all six are `inline` before upgrade. ui-sdk's injected CSS then makes `ui-button` and `ui-input` `contents` and `ui-field` and `ui-field-label` `block`, and the `m3-*` wrappers stay `inline`.
    - The warning OD-02 saw in the emulator, `<ui-button> needs an element inside it`, appeared only on the control element with no child, never on server markup.
  - Native forms. In all four browsers and both frameworks, before script (JavaScript disabled) and after activation, submission sent `name=Ada&email=ada%40example.com` with one entry per name, and the reset button left both inputs empty. The web component server renderer must write `name` on the `<input>`, because `partAttrs` for the field's control part doesn't include it.
  - Motion in styles. Spring sampled from `solveSpring` (damping ratio 0.8, stiffness 380, response = 2π/√380) into a 41-stop `linear()` with an overshoot of 0.0151.

    | Check | Result in all four browsers unless noted |
    | --- | --- |
    | Pointer press | 4 transitions, one per corner, 20px to 8px; `linear()` is on the effect timing |
    | Overshoot | lowest radius 7.8188px, 0.1812px past the 8px target; 223 of 401 samples past it |
    | Script blocked | 4 transitions, `:active` true |
    | `prefers-reduced-motion: reduce` | 0 transitions; radius 8px on press and 20px on release at once |
    | Release at 15% of the forward duration, transition paused there | Before: 14.4272px, moving 0.4685px inward per 1% of the forward duration. After: a new transition starts at 14.4272px (0px jump) at progress 0, moving 0.1176px outward per 1%, with 0.4644 of the full duration. |
    | Release partway, running freely | Step across the reversal frame 0.725px to 1.017px; largest forward step 1.574px to 1.697px |
    | `:active` on Space | yes in both Chromium versions and WebKit; no in Firefox |
    | `:active` on Enter | no in every engine |

    The value is continuous. The easing restarts from zero progress, so the motion turns from 0.4685px inward to 0.1176px outward in one step: the spring's velocity is lost.
  - Device Preferences with script blocked. Values changed among the 27 `color`, `background-color`, and `border-top-color` values of the 9 Parts, the same for both frameworks:

    | Emulation | Chromium 156 and 125 | Firefox 157 | WebKit 27.2 |
    | --- | --- | --- | --- |
    | `prefers-color-scheme: dark` (`light-dark()`) | 15 | 15 | 15 |
    | `prefers-contrast: more` (media query) | 11 | 0 when switched after load; applied when set before load | 11 |
    | `forced-colors: active` | 23 | 15 | 1 |

    `matchMedia` reported each emulated value as matching in every engine. WebKit changes only the library's own `@media (forced-colors: active)` border, because WebKit doesn't force colors.
  - Oldest browsers:
    - Chromium 125: every deterministic result matched Chromium 156. Its free-running reversal steps and its pixel count without a library stylesheet (9,602) fall inside the ranges above.
    - Firefox 125 and WebKit 17.4: not run. nixpkgs never packaged Playwright 1.44. `pkgs/development/web/playwright/driver.nix` went from 1.40.0 to 1.46.0 on 2024-08-24, and before 1.46 its Linux browser set held only Chromium, wrapped from nixpkgs `chromium`. Playwright drives only its own patched Firefox and WebKit builds, and its download was outside this spike's rules.
    - By MDN data and the CSS rule for values invalid at computed-value time, not by measurement: WebKit 17.4 lacks `light-dark()`, so every color written with it, in this stylesheet and in ui-sdk's `web.css`, falls back to transparent or inherited.
  - Harness note: one build that set `NODE_ENV=development` for Vite gave Svelte's `hydration_mismatch` warning and rebuilt all 9 Parts. A build-configuration change alone removed it. Root cause not isolated.
  - Docs or types that turned out wrong or missing:
    - `partAttrs` for a field's `control` part has no `name`. The field's `name` reaches the `<input>` only on upgrade, and neither the Field page nor the server-rendering page says so.
    - The upgrade's transient rewrites of `for` and `aria-describedby` aren't documented. For 4 of the 7 mutations, `for` points at an id that doesn't exist.
    - The Svelte Field page doesn't say that `FieldDescription` renders a `<p>` and `FieldLabel` a `<label>`, which decides which host element rules reach them.
    - `@ui-sdk/core/gesture` still exports only `solveSpring`, marked `@experimental`. `springLinearEasing` and `settleTime` are declared in `spring.d.ts` but not exported.
    - Nothing found wrong in the `@layer ui-sdk` docs: `web.css` and the injected CSS lost to both stylesheet options.

## Options and trade-offs

| Measure | Outside any layer, every selector starting with the library marker | In a declared layer |
| --- | --- | --- |
| Losses to unlayered resets (Tailwind 3, Bootstrap 5) | 0 to 1 of 208 | 8 to 42 of 208 |
| Losses to a layered reset (Tailwind 4) | 0 in either order | 0 or 58, depending on load order |
| Losses to `@ui-sdk/core/web.css` | 0 | 0, given `@layer ui-sdk, m3;` |
| Losses to a host rule more specific than the marker | 21 to 23 | 21 to 23 |
| Override with one unlayered class | No; with flat qualifiers, only when loaded after | Yes, in any order |
| Override with a marker-qualified rule or a custom property | Yes, in any order (flat) | Yes |
| Override with Tailwind 4 utilities | Never | Only when the host's layer order puts `m3` before `utilities` |
| First paint, upgrade, forms, motion, and preferences | Same | Same |

- Marker-first selectors keep every rule off elements the library doesn't own, under either option. Two wrapper rules, `:where(m3-button, ui-button, ui-input) { display: contents }` and `:where(m3-text-field) { display: block }`, select tag names, not the marker. For `ui-button` and `ui-input` they set the value ui-sdk injects; the `m3-*` tags are the library's own.
- Flat qualifiers cost nothing in protection (same losses as unlayered) and make a one-class override work when it loads after the library.

## Recommendation

- **Chosen option:** Outside any layer, every selector starting with the library marker
- **Why it fits:**
  - Risk 10 asks whether host styles override the library. Unlayered lost 0 of 208 properties in 7 of 8 common host setups and 1 in the eighth. Layered lost 42 to Tailwind 3 preflight, 8 or 9 to Bootstrap reboot, and 58 to Tailwind 4 preflight when the library loaded first. Each layered loss changes the button's shape, colors, or type on a page the library doesn't control.
  - Its cost is overriding. Two stylesheet rules bound that cost: option and state qualifiers inside `:where()`, so any `[data-m3="…"].class` rule wins in any order; and custom-property hooks for the properties a Theme or team may override, which worked in every order, option, and browser.
  - Nothing else separates the options: first paint, upgrade, forms, motion, and preferences measured the same under both.
- **Rejected options:**
  - In a declared layer: any unlayered reset beats it (42 of 208 to Tailwind 3 preflight), and its result with Tailwind 4 depends on load order (0 or 58 lost).

## Downstream impact

- **ADRs to write or update:** none exist yet. Stage 3 should record in one ADR: unlayered marker-first selectors, qualifiers in `:where()`, custom-property hooks for overridable properties, a marker on every wrapper the server writes so the two tag-name rules can select it, the wrapper and `[data-m3][hidden]` display rules, Device Preferences as `@media` and `light-dark()` rules, and the two known loss cases (equal-specificity host rules loaded later, and more specific host rules).
- **Tickets unblocked:** none
- **Work still held:**
  - Keyboard press feedback for CAP-007, CAP-008, and CAP-024 can't be met in styles alone: `:active` never applies on Enter, and not on Space in Firefox.
  - The interrupted spring for CAP-008 can't be met in styles alone: risk 8 is confirmed.
  - Dark scheme for CAP-032 in WebKit 17.4 can't rely on `light-dark()` (MDN data; unmeasured).
- **Register entry closed:** OD-03, "Outside any layer, every selector starting with the library marker".
- **Tickets to add or split:** none now. When Stage 4 plans, BND-08 needs a host-styles conformance page with the setups above, and BND-05 may need a pressed state attribute set from script for keyboard presses.
- **Spec edits required:** Stage 2 or Stage 3 owns these. This spike edits none.
  - Risk 1: appearance, upgrade, forms, motion, and preferences now hold in Chromium 125 and 156, Firefox 157, and WebKit 27.2. Firefox 125 and WebKit 17.4 remain unmeasured.
  - Risk 3: server and upgraded markup ended equal, but the upgrade wrote 7 transient attributes. The equivalence check must compare the end state. The renderer must also copy the `name` rule.
  - Risk 8: confirmed. The value stays continuous (0px jump), but the easing restarts and the spring's velocity is lost. By the risk's own mitigation, press feedback joins the script list or becomes a Deviation.
  - Risk 9: unchanged. Server markup painted correctly with JavaScript disabled, but markup produced ahead of time wasn't tested.
  - Risk 10: mitigated for common resets. It remains for host rules more specific than the marker (21 to 23 losses under either option) and for Tailwind 4 utilities, which can't override unlayered rules.
  - CAP-020 holds in all four browsers, both frameworks, before and after activation. CAP-031 holds in styles alone. CAP-047 holds by construction under either option, since every Part rule selects the marker; its effect on host elements wasn't measured. CAP-049 holds with either stylesheet (0 values, 0 pixels changed). Without the library stylesheet, web components fail it (21 values). CAP-071 holds: the page matches with JavaScript disabled, and native submit and reset work.
  - CAP-034: WebKit has no forced-colors mode, so only the library's own forced-colors rule applies there.
- **Unproven:**
  - Firefox 125 and WebKit 17.4.
  - Physical keyboards and operating-system preference switches. Every input was emulated by Playwright, including Firefox's Space result and its contrast switch after load.
  - Visual correctness against the NFC-01 pictures. This spike compared computed values and pixels between states, not against references.
  - Host styles beyond the eight setups tested, other components, and markup produced ahead of time.
  - The cause of the one Svelte hydration mismatch seen in a different build configuration.
