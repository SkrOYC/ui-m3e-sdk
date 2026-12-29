# MEW-Q001 hosted browser verification

The [browser verification report](../../../reference/reviews/browser-verification.md) identifies the measured targets and the remaining NFC-05 coverage. A passing probe establishes only the checks it ran.

## Integrated desktop verification

[Run 52557422608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608) at `f5ce692f20432394e8dadbc746e835783a648ea2` passed **91 of 91 checks** after the [initial scroll correction](visual-review.md#first-wheel-input). The versions, runner images, fixture identities, feature checks and Compose dimensions matched the [version table](#verification-after-the-menu-and-button-repairs). Each of the seven job logs contains 13 passes.

[Chrome 126](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615468651) · [Chrome 159](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469405) · [Edge 126](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469185) · [Edge 159](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469357) · [Firefox 128](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469493) · [Firefox 162](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469313) · [Safari 27.2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52557422608/job/162615469483)

### Frame navigation

[Run 52546745476](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476) at `d05a55a0e5cec7f73c992d063fd9c4bda4434493` passed **91 of 91 checks** on the first attempt. The seven sessions used the same runner images, browsers, drivers, Vite 8.4.3 fixtures and picture sizes as the [version table](#verification-after-the-menu-and-button-repairs). All 13 checks passed in each of [Chrome 126](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578347876), [Chrome 159](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578347332), [Edge 126](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578347956), [Edge 159](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578347873), [Firefox 128](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578347933), [Firefox 162](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578348056) and [Safari 27.2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546745476/job/162578348006).

At `2af8e57`, [the first Edge 126 attempt](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52544887100/job/162571900342) could not find the Menu popup or trigger. [The same job passed on retry](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52544887100/job/162573614319). The logs did not identify the cause.

A separate Chromium 125 control delayed the iframe request by 320 ms and started the measurement at the host's `DOMContentLoaded` event. The initial `about:blank` document already reported a complete state. All six adapter and direction combinations produced the same missing-control error. The fully loaded controls passed. The [revised check](../../../conformance/cloud/checks.ts) waits for the eager frame's host to load, then verifies the requested document and its controls before measuring. Both delivery orders passed. Chromium 125 and 156, Firefox 157 and WebKit 27.2 still rejected missing markup, an unexpected child URL and an aborted navigation. The six hidden-overflow controls still failed.

## Verification after the Menu and Button repairs

[Run 52537656220](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220) at `c65d3ad1e4f0dea69c18c3644a8dbc7145076d52` passed **91 of 91 checks** on 2026-12-29. All seven jobs used runner-local Vite 8.4.3 at `http://127.0.0.1:4173/`. Linux used Ubuntu 24.04.5 LTS, image `ubuntu24 / 20261129.29.1`. Safari used macOS 26.7.3, build `25G342`, image `macos26 / 20261215.0569.1`.

| Job and log | Session and driver | Script-blocked Menu | Compose picture |
| --- | --- | --- | --- |
| [chrome-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972048) | Chrome for Testing and ChromeDriver 126.0.6478.182 | Compact | 93 × 48 |
| [chrome](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972181) | Chrome for Testing and ChromeDriver 159.0.8154.112 | Anchored | 93 × 48 |
| [edge-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972222) | Edge and Edge WebDriver 126.0.2592.87 | Compact | 93 × 48 |
| [edge](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972003) | Edge and Edge WebDriver 159.0.4402.72 | Anchored | 93 × 48 |
| [firefox](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972069) | Firefox 128.0 and geckodriver 0.37.1 | Compact | 98 × 48 |
| [firefox-current](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972243) | Firefox 162.0.2 and geckodriver 0.37.1 | Anchored | 98 × 48 |
| [safari](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546971635) | Safari 27.2 and SafariDriver 21625.2.8.18.4 | Anchored | 93 × 48 |

Each verification log contains three Button checks, three Loading Indicator checks, six Menu checks and one Compose picture comparison. Firefox 128.0 restored nearest-region motion without CSS `@scope`. In every session, native wheel input exposed the last action at 280 × 280 CSS pixels in both inline directions across Svelte, React and Web Components. All six actions passed bounds and hit testing. Compose pixels matched across adapters within each session. The [local visual review](visual-review.md) covers the additional states, motion and scrollbar observations.

## Firefox before and after the motion repair

The retired probe reproduced the region-motion failure in Firefox 127.0 before MEW-K002 in [run 47082876252](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252). The [rebase push for PR #14](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379) tested `40b85fcfdb7632f2370ed043feae68c5bf47ee2c` on 2026-12-03. Its tree matches `d19c2b0` on the default branch. [Firefox job 144492962359](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379/job/144492962359) passed all six checks, including Loading Indicator server equivalence and nearest-region motion in Svelte, React and Web Components with CSS `@scope` unavailable. Firefox 127.0 was the mainline floor for that earlier window.

## Initial replacement workflow

[Run 52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608) ran on `pull_request` on 2026-12-29 UTC. It checked out `00830c8e73f6cb0507b4040229270415f5775294`, the test merge of head `ee483cc2a962b4876210993ec1d9518ff192f366` into `7a547062dbd2dd824cda871f39e5de212cdd7eb0`. The merge and head share tree `83efb72e74b83fbc9a417141bd9db3096f6df5f5`. All jobs used Vite 8.4.3 at `http://127.0.0.1:4173/`.

| Job | Runner | Browser and driver | Result |
| --- | --- | --- | --- |
| [Safari](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152008941) | macos-26, image 20261215.0569.1, macOS 26.7.3 (25G342) | Safari 27.2, SafariDriver 21625.2.8.18.4 | 12 of 12 |
| [Firefox](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009297) | ubuntu-24.04, image 20261129.29.1, Ubuntu 24.04.5 LTS | Firefox 128.0, geckodriver 0.37.1 (300705c65d1b) | 12 of 12 |
| [Edge](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009515) | ubuntu-24.04, image 20261129.29.1, Ubuntu 24.04.5 LTS | Edge and Edge WebDriver 158.0.4370.45 | 12 of 12 |

[Run 52446051185](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051185) repeated all 36 checks on the push of `077e715d7ad2bb03c7999f43376d740d887dc08c` to `master`. Firefox 128.0 lacked CSS `@scope` and the combined anchor positioning and `anchor-scope` support the Menu requires. The three adapters passed the region-motion test, and both inline directions rendered the initial Menu in a 280 × 280 CSS pixel viewport before activation.

These jobs measured action geometry after programmatic scrolling. In a separate Chromium 125.0.6422.141 control at `077e715`, wheel input moved the popup 169 of 169 CSS pixels in every adapter and direction. Overriding only the popup's `overflow-y` to `hidden` prevented wheel movement in all six cases. The initial check still passed all six, so these runs alone cannot establish user reachability.

## Desktop verification with native input

[Run 52507616708](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708) used `workflow_dispatch` at `fa19546976630d3c4ce27f085b921b7a1674cf6a` on 2026-12-29. All seven jobs passed 13 checks each. The six Linux jobs ran on Ubuntu 24.04.5 LTS, image `ubuntu24/20261129.29.1`. Safari ran on macOS 26.7.3 (25G342), image `macos26/20261215.0569.1`. All used runner-local Vite 8.4.3 at `http://127.0.0.1:4173/` after `/fixtures/harness-ready` returned `ready`.

| Browser | Driver | Job | Anchored placement available | Compose Button pixels |
| --- | --- | --- | --- | --- |
| Chrome for Testing 126.0.6478.182 | ChromeDriver 126.0.6478.182 | [chrome-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017692) | No | 93 × 48 |
| Chrome for Testing 159.0.8154.112 | ChromeDriver 159.0.8154.112 | [chrome](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017849) | Yes | 93 × 48 |
| Edge 126.0.2592.87 | Edge WebDriver 126.0.2592.87 | [edge-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017375) | No | 93 × 48 |
| Edge 159.0.4402.72 | Edge WebDriver 159.0.4402.72 | [edge](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017505) | Yes | 93 × 48 |
| Firefox 128.0 | geckodriver 0.37.1 | [firefox](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017623) | No | 98 × 48 |
| Firefox 162.0.2 | geckodriver 0.37.1 | [firefox-current](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017733) | Yes | 98 × 48 |
| Safari 27.2 | SafariDriver 21625.2.8.18.4 | [safari](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708/job/162445017816) | Yes | 93 × 48 |

For each browser, three Button checks covered accessibility and touch targets, three Loading Indicator checks covered server equivalence and region motion, and six Menu checks covered both inline directions for Svelte, React and Web Components. Firefox 128.0 lacked CSS `@scope`. All three adapters restored full motion after the nearest region switched to reduced motion. The three older Linux targets lacked the combined CSS anchor positioning and `anchor-scope` support. Their initially open, script-blocked Menus used the compact fallback.

Each 280 × 280 CSS pixel Menu check required wheel movement and a visible last action before inspecting all six rows for clipping, visibility and hit testing. The trigger and popup stayed in place. Chromium 125 rejected the same six hidden-overflow controls that passed the original check. Separate local controls also rejected a transparent row and an overlay. Simulated WebDriver errors for a lost session or window produced unsuccessful runner results. A component assertion remained a check failure.

Each job also compared the Compose Button across the three adapters. Every size and decoded RGBA pixel matched within its browser session using that browser's available fonts. The dimensions in the table are observations. This comparison leaves the reviewed Button pictures and full Release Gate requirements unchanged.

The [first expanded run](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52506502839) exposed missing fixture fonts, a wheel movement that stopped short in Firefox 128.0 and inconsistent scrolling across Safari documents. The passing run used the ordinary Button fixture, paced wheel input and a fresh input state for each document.

After fixture startup moved ahead of driver startup, [run 52508654074](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52508654074) repeated the 91 desktop checks at `9ee80c01829282411c8b43f173cfb23b569f37f1`. All passed with the same browser and runner identities, picture dimensions and CSS support observations.

[Run 52513225528](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52513225528) at `ad4cbb2be3e44f29c5124d2219aab65730db4005` checked the frame from its parent document. It required the frame at the unscaled viewport origin and an unobstructed hit in both documents. All 91 checks passed. The seven runner identities, browser versions, dimensions and results matched the previous run. On Chromium 125 the revised path passed all six normal controls and rejected all six hidden-overflow controls.

[Run 52519051302](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52519051302) at `5ad33ae67ffd2f4a99e089c1f63ca06e2ac16263` and [run 52525155027](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52525155027) at `b0bebce03cd054422b7cd7a8cec6c09409b5712e` repeated all 91 desktop checks. The recorded versions, support observations and Compose dimensions were unchanged.

## Mobile Safari pilot

The iPhone 16 Simulator reached the script-blocked Menu on [iOS 18.5](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52515044214) and [iOS 18.6](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52516508141). SafariDriver stopped responding after the gesture. In [run 52522302447, attempt 2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52522302447/attempts/2) at `811bd8e904cf381960acd10392bfb9287f1bf092`, the driver returned from the drag on iOS 18.5, then timed out during the check of the final action and again during session cleanup. No mobile case passed. The desktop workflow at `b0bebce` removed the experimental option.

The desktop results leave older Safari, real mobile browsers, the Firefox ESR scope decision and the remaining First Tier behavior and picture cases open. The [coverage limits](../../../reference/reviews/browser-verification.md) apply to any promotion decision.

## Shared-region styles before activation

At `fa19546976630d3c4ce27f085b921b7a1674cf6a`, Playwright 1.64.1 opened `/fixtures/buttons-mixed` with page JavaScript disabled, a 1000 × 800 CSS pixel viewport and light color scheme. All three adapters shared the same `data-ui-m3e-scheme="auto"` ancestor. The page had no `data-ready` marker. Each adapter rendered one small, round, filled Icon Button and its surface.

For each element, collect every property name enumerated by `getComputedStyle` in any adapter and compare the corresponding `getPropertyValue` strings across all three adapters in that browser. The control measured 48 × 48 CSS pixels and its surface 40 × 40 with a background of `rgb(243, 237, 247)`. The [styles and settings contract](../../tech-spec/contracts/styles-and-settings.meta.yaml) requires matching styles in a single region with scripts blocked.

| Browser | Control properties | Surface properties | Differences |
| --- | ---: | ---: | ---: |
| Chromium 156.0.8078.4 | 982 | 983 | 0 |
| Firefox 157.0 | 885 | 886 | 0 |
| WebKit 27.2 | 933 | 934 | 0 |
| Chromium 125.0.6422.141 | 377 | 377 | 0 |

Repeating the comparison after the shared adapter and Web changes at `2af8e57` gave the same property counts, dimensions and zero differences. The standard, vibrant and nested Web Menu captures in both schemes also matched the six retained [Menu states](menu-states.png).

## Verification of earlier browser records

The [full CI run at the original merge](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051260) exercised all five later preview families on Chromium 125.0.6422.141. Its oldest-browser job passed 27 FAB, 42 Button Group, 30 Checkbox, 24 List and 24 Progress Indicator cases. The older local runs used Chrome 157 under the same project name. These Playwright checks and the native First Tier WebDriver checks cover different fixtures.

For the [Progress Indicator repair](../../../conformance/cases/progress-indicator/progress-indicator.test.ts) at `74ec00d`, all 24 cases passed in each of Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2 and Chromium 125.0.6422.141 with Playwright 1.64.1. The forced-color check compared the circular stroke against the primary color measured before enabling forced colors. Pixel checks required the visible indicator, icon and label to match their respective system colors composited over the button background. At that revision the border had zero width and contributed no visible pixels.

After integration, `pnpm --filter @ui-m3e-sdk/conformance exec playwright test cases/progress-indicator/progress-indicator.test.ts --grep "renders light, dark, forced-color roles"` passed all 12 combinations of browser project and adapter.

The visual check found that the Downloading composition had no visible edge in forced colors. At `ba91fdf` it had a rounded face, an inset edge and a separate focus ring. The same change restored the visible labels and text icons on selected Buttons and removed the Button Group workaround. The focused repeat passed 72 Button and Button Group cases and 24 Progress Indicator cases across the four browser projects.

The [default-branch job at `077e715`](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051260/job/162240421370) passed all 12 Chromium Text Field density pictures, all 19 Firefox cases in `conformance/tests/web-fill.test.ts` and the WebKit React Dialog touch check at every density. The same checks passed locally at `9ee80c0`. That verifies the requested repeat of the earlier failures. The [MEW-V002 investigation](../MEW-V002/summary.md) explains the WebKit transition race and leaves the cause of the Firefox timeouts unconfirmed.

The same hosted job also passed the 12 Card disclosure pictures and four server-render and adapter parity cases. Each browser's `expressive-fixed-disclosure.png` matched the [retained size and digest](../MEW-O004-disclosure/manifest.yaml) at both `077e715` and `c65d3ad`.

## Packed motion styles

At `689efcb` the packed Core files for the [Loading Indicator](../../../packages/core/css/components/loading-indicator.css) and its generated styles matched the workspace files byte for byte. A consumer imported the packed base sheet followed by the component sheet. Vite 8.4.3 with default production settings and Bun 1.4.4 with `--target browser --minify` each preserved the empty `--ui-m3e-loading-indicator-reduced-motion` declarations.

Each output was loaded with page scripts disabled, using the Web server renderer's indeterminate Loading Indicator. Chromium 125.0.6422.141 and 156.0.8078.4, Firefox 157.0 with CSS `@scope` disabled, and WebKit 27.2 all produced the following sequence.

| Nearest region | Device preference | Computed animations |
| --- | --- | --- |
| Full | No preference | Morph, turn and revolve |
| Reduced inside full | No preference | Fade |
| Full restored | No preference | Morph, turn and revolve |
| Auto | Reduced | Fade |
| Full | Reduced | Morph, turn and revolve |

Removing only the empty declarations in each output left the three spatial animations running through both reduced states in all eight controls. This result covers the two tested build configurations.

## Packed option diagnostics

At `c65d3ad`, the public `renderMenu` function used the standard palette for an unsupported variant. The development build was silent for that value even though the positive control emitted `symbol.load-failure`. The [shared serializer](../../../packages/core/src/descriptions/adapter.ts) at `76e10ac` used the existing catalog to identify the component and option without converting the rejected value to text.

The first declarative check found a separate path. A bare Menu normalized its choice before the serializer saw it. A single invalid Card variant produced two reports during setup. At `3dcbc1e`, the readers used the descriptions for the allowed values. Reapplying the same invalid Menu attribute still reported it again. At `2af8e570f27489a78da81f3b1a50f5020cc8fda4`, unchanged assignments were silent.

The [packed fixture](../../../tools/verify-packages/fixtures/smoke.ts) and [consumer checks](../../../tools/verify-packages/consumer.ts) ran with `pnpm verify:packages` in the two Vite 8.4.3 builds. The unsupported server-rendered Menu variant produced exactly the same markup as an explicit standard variant. The Chromium run also checked bare Button, Icon Button, Card, Dialog, Menu, Switch and Text Field inputs.

| Check | Development | Production |
| --- | --- | --- |
| Server Menu, declarative choices and Card updates | 12 `component.unknown-option-value` reports in the expected component and option pairs | No reports |
| Repeated invalid Menu variant and motion values and an unrelated title update | No additional reports | No reports |
| New invalid Menu variant and motion after valid resets | One report for each option | No reports |

The initial count includes two distinct invalid Card assignments separated by a valid change. Reading the same variant again left the count unchanged. The checks also rejected console messages containing the supplied invalid attribute strings.

A separate Bun 1.4.4 browser build of the Web Menu exercised eleven states per mode in Chromium 125 and 156, Firefox 157 and WebKit 27.2. Every development run reported the four newly invalid choices, and every production run stayed silent. The outputs covered initial markup, repeated assignments, unrelated changes, valid settings, invalid resets and attribute removal. The production bundle omitted the reporter-specific marker. The public catalog strings can remain in a bundle.

### Server-rendered defaults and activation

At `ac15054` the inner Parts could use their defaults while the outer Button, Card or Navigation element retained an unsupported attribute. With a number or object as a variant, the Web server renderer could throw during escaping. Invalid JavaScript values for Button toggle and Card clickable could also bypass the warning. For Loading Indicator, a rejected containment option could enable the wrapper while leaving the inner Part uncontained.

At `d8d10a7` the [server tests](../../../packages/web/src/server/index.test.ts) and packed fixture exercised the shared choice handling. The packed Chromium consumer checked another 11 invalid choices through rendering and activation. The invalid options produced the same server markup as omitted choices. The controls retained their declared behavior, including a submit button, a linked Card and a contained Loading Indicator. Each invalid choice reported once in development and stayed silent in production.

The server-rendering repeat used React, Svelte and Web Components with 13 option and configuration pairs per adapter. Each pair received an unsupported string, a number, `null` and an object whose string conversion throws. All 156 cases per mode rendered the omitted-option result. Development identified the rejected option without including its value. Production emitted no warning. Valid choices and omissions stayed quiet in both modes.
