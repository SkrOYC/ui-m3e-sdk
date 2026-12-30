# First Tier desktop verification

On 2026-12-30 UTC, [standard run 52657946464](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464) passed 336 checks on seven targets. [Fallback run 52657954678](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678) passed another 1,248 on 26 archived targets. Both used [revision 093b576](https://github.com/SkrOYC/ui-m3e-sdk/tree/093b5766dcd6d4c07b6a58f876e4c38eceaa24b5). The 33 jobs produced 891 original family pictures. All 297 comparisons matched at equal dimensions with zero differences in decoded RGBA pixels across Svelte, React and Web Components.

## Reproduce the observations

The [current workflow](../../../.github/workflows/browser-verification.yml) starts only by manual dispatch. The following steps reproduce the measured revision.

Dispatch [browser-verification.yml](https://github.com/SkrOYC/ui-m3e-sdk/blob/093b5766dcd6d4c07b6a58f876e4c38eceaa24b5/.github/workflows/browser-verification.yml) once with `group=standard` and once with `group=fallback`. The jobs use Node.js 24.22.2, pnpm 12.9.0, Bun 1.4.4, a frozen workspace install and Vite 8.4.3. The [launcher](https://github.com/SkrOYC/ui-m3e-sdk/blob/093b5766dcd6d4c07b6a58f876e4c38eceaa24b5/conformance/cloud/hosted.sh) pins and verifies the Linux downloads. Each job runs `pnpm conformance:cloud` against its own WebDriver and fixture server. Its summary and `browser-verification-<target>` artifact contain the version and check log. The artifact includes 27 original element PNGs and three compact Menu samples.

The Linux image was Ubuntu 24.04.5 LTS (`ubuntu24 / 20261129.29.1`). The bundled Safari and SafariDriver ran on macOS 26.7.3 build 25G342 (`macos26 / 20261215.0569.1`). The [measurements](desktop.csv) preserve each job URL, start time, exact versions, viewport sizes, support conditions, picture dimensions and scrollbar samples. Edge 127 and 128 used the [first three matching version components](https://learn.microsoft.com/en-us/microsoft-edge/webdriver/#download-microsoft-edge-webdriver).

Compared with [the earlier standard group](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52650010615) and [archive group](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52650051058) at `98420ad`, 822 of 891 initial state pictures were unchanged. All 69 differences involved Menu after its paint repair. All adapters continued to agree inside each session.

The seven standard targets use the desktop pins selected for the December 29 review. The window from 2024-06-30 to 2026-12-30 yielded the same three Linux floors. The [Chrome for Testing](https://googlechromelabs.github.io/chrome-for-testing/last-known-good-versions.json), [Edge](https://edgeupdates.microsoft.com/api/products?view=enterprise) and [Firefox](https://product-details.mozilla.org/1.0/firefox_versions.json) stable feeds still matched the current Linux rows when checked on December 30 UTC. Recompute NFC-05 at Release.

## Results by browser

Each job passed all 48 checks. The [case table](../../../conformance/cloud/README.md) identifies each action and input. Each of the three adapters passed Button accessibility and touch targets, Loading Indicator server equivalence and nested region motion, and two Menu wheel checks. Each then passed one public state change for every First Tier family. One picture comparison per family completes the count. Firefox 128 through 145 passed without CSS `@scope`.

The Menu layout column describes the script-blocked 280 × 280 frame in both directions. All six wheel cases per job reached the last action before the per-row geometry checks. Of the 33 sessions, 29 lacked the combined anchor positioning and `anchor-scope` condition. The final three columns come from a fresh Svelte LTR observation after those checks. Distances are CSS pixels.

| Browser job | Driver | Menu layout | Gutter (px) | Scroll after one tick (px) | Idle scroll (px) |
| --- | --- | --- | ---: | ---: | ---: |
| [Chrome for Testing 126.0.6478.182](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958853637) | ChromeDriver 126.0.6478.182 | Fallback | 15 | 169 | 169 |
| [Chrome for Testing 159.0.8154.112](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958853900) | ChromeDriver 159.0.8154.112 | Anchored | 15 | 113 | 113 |
| [Edge 126.0.2592.87](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958854044) | EdgeDriver 126.0.2592.87 | Fallback | 15 | 169 | 169 |
| [Edge 159.0.4402.72](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958854063) | EdgeDriver 159.0.4402.72 | Anchored | 15 | 113 | 113 |
| [Firefox 128.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958853971) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 162.0.2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958854119) | geckodriver 0.37.1 | Anchored | 0 | 113 | 113 |
| [Safari 27.2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464/job/162958853942) | SafariDriver 21625.2.8.18.4 | Anchored | 17 | 113 | 113 |
| [Chrome for Testing 127.0.6533.119](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881980) | ChromeDriver 127.0.6533.119 | Fallback | 15 | 169 | 169 |
| [Chrome for Testing 128.0.6613.137](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882149) | ChromeDriver 128.0.6613.137 | Fallback | 15 | 169 | 169 |
| [Chrome for Testing 129.0.6668.100](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882039) | ChromeDriver 129.0.6668.100 | Fallback | 15 | 169 | 169 |
| [Chrome for Testing 130.0.6723.116](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882252) | ChromeDriver 130.0.6723.116 | Fallback | 15 | 169 | 169 |
| [Edge 127.0.2651.105](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881924) | EdgeDriver 127.0.2651.107 | Fallback | 15 | 169 | 169 |
| [Edge 128.0.2739.79](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882121) | EdgeDriver 128.0.2739.81 | Fallback | 15 | 169 | 169 |
| [Edge 129.0.2792.65](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882238) | EdgeDriver 129.0.2792.65 | Fallback | 15 | 169 | 169 |
| [Edge 130.0.2849.68](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882305) | EdgeDriver 130.0.2849.68 | Fallback | 15 | 169 | 169 |
| [Firefox 129.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881984) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 130.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882065) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 131.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881910) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 132.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882194) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 133.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881665) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 134.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882007) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 135.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882141) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 136.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882059) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 137.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881973) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 138.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881970) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 139.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882020) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 140.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881884) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 141.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882013) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 142.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881933) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 143.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958881995) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 144.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882200) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 145.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882094) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |
| [Firefox 146.0](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678/job/162958882113) | geckodriver 0.37.1 | Fallback | 12 | 137 | 185 |

## Visual review

The [Material Menu guidelines](https://m3.material.io/components/menus/guidelines) show a scrollbar thumb throughout the [scrolling example](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmhloe6n0-GM3_Menus_Guidelines%2027_IA_v01.mp4?alt=media). The [Chrome and Edge samples](wheel-chromium.png) show a persistent thumb in the standard jobs. In the [Safari and Firefox samples](wheel-native.png), Firefox 128 kept a visible thumb. Firefox 162 showed one after the first wheel tick and lost it at idle. Safari reserved 17 CSS px but no thumb is visible before the wheel request, at 430 ms or at 3,344 ms. The recordings cannot establish what appeared between those requests. MENU-08 remains open.

[Safari 27.2](states-safari.png), [Firefox 128](states-firefox.png) and [Chrome 159](states-chrome.png) show the same nine cases. The selected Switch, Icon Button and Search destination, updated Text Field, Dialog focus and Menu checkmarks are visible. The dialog crops include the backdrop behind the corners. At the narrower Chromium width, Navigation uses its collapsed rail. The Chrome 159 Menu has a scrollbar with Grid at the lower edge. The seven sessions use the same routes, with the layout and typography specific to the browser. See the [family index](../../../reference/readiness/coverage.md) for the comparisons with the dated Material examples and the remaining gaps.

## Failure controls and corrections

- An [early Safari run](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52636668775) differed on the React Dialog and preserved no image of the mismatch. The precise cause is unknown. The runner now waits for the backdrop and panel, checks that five points hit the target and retains each initial picture. It also suppresses the target’s paint in the disposable page and rejects an unchanged capture. This caught an opaque cover that ignored pointer events. A removed column, one altered pixel, blank images, an absent target and an incorrect state all failed their controls.
- The wheel checks send four ticks together and start the existing three-second final-row check immediately. Waiting for an idle picture first had admitted a 3.5 second reveal. The corrected check rejected that case, including a control with one pixel of early movement. A 500 ms reveal passed. Withheld wheel input failed all six cases. The diagnostic samples are separate. Across all 33 jobs the first capture request followed wheel input by 411–531 ms and the idle request by 3,238–3,498 ms.
- Earlier hosted pictures agreed on a serif fallback when the local-only Text Field font request failed. The device route now uses the SDK’s default sans-serif family without requesting that font. The local control kept Roboto. At twice the device density, the leading person symbol uses a 48 px mask from the [pinned SVG](../../../conformance/cases/text-field/person.svg). To reproduce it, decode the SVG data URL in Chromium 156.0.8078.4, draw it into a transparent 48 × 48 canvas at full size and export a PNG. The original 24 px mask remains at 1×. The 48 local Text Field reference comparisons still passed.

These are preview samples of state changes and picture parity. Full behavior, older desktop Safari, the applicable mobile devices, human accessibility review and owner decisions remain prerequisites for promotion. See the [browser review](../../../reference/reviews/browser-verification.md) for the handoff to MEW-R001.
