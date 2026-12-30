# First Tier supported-browser verification

**Hold EPIC-R.** All nine families remain in preview. [NFC-05](../../.constitution/product/constraints.yaml#L38-L46) requires behavior and picture comparisons for the current release and the oldest release in the preceding 30 months for each supported desktop and mobile browser. Recompute those versions at Release. Uncovered cases go to Stage 3 and the owner under OD-06, including compact Menu fallback gaps under OD-10. OD-11 and OD-12 remain separate owner decisions in the [readiness package](../readiness/README.md#outstanding-proof-and-prerequisites).

## Preview verification

### Desktop

On 2026-12-30 UTC at `093b576`, the [seven standard jobs](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464) passed 336 checks and the [26 archived builds](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678) passed 1,248. Each session ran 12 existing checks, 27 [family actions](../../conformance/cloud/README.md#run-on-github-actions) and nine picture comparisons. All 297 sets of nonblank Svelte, React and Web Components pictures matched in dimensions and decoded pixels within their session. [Versions and measurements](../../.constitution/evidence/MEW-W002/desktop.csv) · [Visual review and failure controls](../../.constitution/evidence/MEW-W002/observations.md#visual-review)

The [desktop results](../../.constitution/evidence/MEW-W002/observations.md#results-by-browser) cover the 2024-06-30 to 2026-12-30 window. In the script-blocked 280 × 280 CSS px Menu, all six wheel cases per browser reached Grid and passed the hit checks. The tested Chrome for Testing and Edge builds from 126 through 130 and Firefox 128 through 146 used the compact fallback. Chrome 159, Edge 159, Firefox 162 and Safari 27.2 used anchors. [Scrollbar persistence](menu.md#native-scrollbars) varied even when the actions were reachable.

### Mobile

- **Android 16 emulators.** At `9bfae09`, Chrome 133 and Firefox 128 and 162 passed 18 Menu scrolling cases and 18 activations across the three adapters and both directions. Firefox 128 needed two swipes on the fallback path. [Twelve of 18 picture sets matched](../../.constitution/evidence/MEW-W002/touch.md#results). At `98420ad`, [all 81 family actions passed](../../.constitution/evidence/MEW-W002/android.md). Of 27 picture sets, 24 matched. Firefox 128 differed on Loading Indicator and Menu, and Chrome 133 differed on Switch. Matching adapters also shared a [Menu focus defect](menu.md#reveal-and-focus).
- **iPhone 16 Simulator.** In [run 52657892525](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657892525) at `093b576`, iOS 18.5 passed all 12 Menu cases. The fallback settled at 169 of 169 CSS px with Grid visible and hittable. The shadow remained after activation and all eight picture sets matched.
- **iPhone 17 Simulator.** In [run 52664784171](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52664784171) at `c9d3abf`, iOS 26.5 passed all 12 Menu cases. The scroll offset settled at 57 of 57 CSS px with Grid visible and hittable. The shadow was visible before and after all six taps. Six of eight picture sets matched. Before and after the LTR tap, React differed from Svelte at eight pixels on the rounded edge of the separate Outside control. The largest channel difference was one. Both comparisons failed despite the differences falling outside the trigger and popup.

The 264 px anchored popup on iOS 26.5 still covered File actions in both directions before activation. The [simulator record](../../.constitution/evidence/MEW-W002/safari.md) separates the earlier nine passing cases, first-use overlay, launch timeouts and foreground control failure from the later measurements.

### Remaining targets

[MEW-R001](../readiness/README.md#outstanding-proof-and-prerequisites) remains on hold. Stage 3 and the owner need the full behavior and picture matrix for the verified candidate, including these gaps.

- Desktop Safari 17.6–18.x remains unmeasured. The hosted desktop image supplied Safari 27.2. Check vendor versions again at Release, including the mainline Firefox window and any ESR versions required by the owner.
- No physical device results are available. The Android image supplied an intermediate Chrome build. Required Chrome and Edge builds were unavailable. The two Firefox emulator sessions cover only the sampled cases.
- The iPhone simulations cover Safari Menu only. The newest installed runtime does not establish the vendor’s current release. Complete the required iOS and iPadOS versions for Safari, Chrome, Edge and Firefox. No iPad or other iOS browser was tested.
- Resolve [Menu placement and scrollbar gaps](../readiness/coverage.md#menu) and the remaining family questions. Equal pictures within one session can reproduce the same defect. Human keyboard and screen-reader checks, owner review of appearance and motion, and authorization to publish remain separate requirements.

The sections below preserve earlier measurements at their original revisions.

## Desktop verification on 2026-12-29

[Run 52537656220](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220) at `c65d3ad1e4f0dea69c18c3644a8dbc7145076d52` passed **91 of 91 checks** after the Menu and Button repairs. The [seven desktop jobs](../../.constitution/evidence/MEW-Q001/observations.md#verification-after-the-menu-and-button-repairs) each passed 12 behavior checks and one picture comparison. The [local visual review](../../.constitution/evidence/MEW-Q001/visual-review.md) records additional states, motion and scrollbar behavior. Its touch inputs ran in desktop Chromium.

[Manual `workflow_dispatch` run 52513225528](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52513225528) at `ad4cbb2be3e44f29c5124d2219aab65730db4005` passed **91 of 91 checks**. Earlier runs [52507616708](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52507616708) at `fa19546976630d3c4ce27f085b921b7a1674cf6a` and [52508654074](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52508654074) at `9ee80c01829282411c8b43f173cfb23b569f37f1` also passed all 91 checks with the same browser and driver versions before the runner checked hit targets in the parent document.

[Run 52519051302](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52519051302) at `5ad33ae67ffd2f4a99e089c1f63ca06e2ac16263` repeated all 91 desktop checks with the same results as run 52513225528.

The six Linux sessions used Ubuntu 24.04.5 LTS (`ubuntu24 / 20261129.29.1`). Safari ran on macOS 26.7.3 build `25G342` (`macos26 / 20261215.0569.1`). The [setup script](https://github.com/SkrOYC/ui-m3e-sdk/blob/c65d3ad1e4f0dea69c18c3644a8dbc7145076d52/conformance/cloud/hosted.sh) records the verified Linux archive and driver SHA-256 digests. Each job retains logs under `browser-verification-<job>`.

| Job | Browser | Driver | Menu path | Compose picture |
| --- | --- | --- | --- | --- |
| [chrome-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972048) | Chrome for Testing 126.0.6478.182 | ChromeDriver 126.0.6478.182 | Compact | 93 × 48 |
| [chrome](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972181) | Chrome for Testing 159.0.8154.112 | ChromeDriver 159.0.8154.112 | Anchored | 93 × 48 |
| [edge-floor](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972222) | Edge 126.0.2592.87 | Edge WebDriver 126.0.2592.87 | Compact | 93 × 48 |
| [edge](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972003) | Edge 159.0.4402.72 | Edge WebDriver 159.0.4402.72 | Anchored | 93 × 48 |
| [firefox](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972069) | Firefox 128.0 | geckodriver 0.37.1 | Compact | 98 × 48 |
| [firefox-current](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546972243) | Firefox 162.0.2 | geckodriver 0.37.1 | Anchored | 98 × 48 |
| [safari](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220/job/162546971635) | Safari 27.2 | SafariDriver 21625.2.8.18.4 | Anchored | 93 × 48 |

For the 2024-06-29 to 2026-12-29 window, the first Linux stable builds were [Edge 126.0.2592.87](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnote-archive-stable-channel) on July 2, [Firefox 128.0](https://product-details.mozilla.org/1.0/firefox.json) on July 9 and [Chrome 126.0.6478.182](https://chromereleases.googleblog.com/2024/07/stable-channel-update-for-desktop.html) on July 16, 2024. The previous Chrome build 126.0.6478.126 shipped June 24. The other Linux rows use the [Chrome for Testing stable](https://googlechromelabs.github.io/chrome-for-testing/last-known-good-versions.json), [Edge stable](https://edgeupdates.microsoft.com/api/products?view=enterprise) and [Firefox mainline](https://product-details.mozilla.org/1.0/firefox_versions.json) versions selected for this run. The Safari row identifies the bundled browser.

### What passed

The [WebDriver runner](https://github.com/SkrOYC/ui-m3e-sdk/blob/c65d3ad1e4f0dea69c18c3644a8dbc7145076d52/conformance/cloud/run.ts) used Vite 8.4.3 at `http://127.0.0.1:4173/` with `svelte`, `react` and `web` in each session.

- `/fixtures/{framework}` passed Button accessibility and touch-target checks. `/cases/loading-indicator/{framework}?motion=full` passed server equivalence and nearest-region motion from full to reduced and back. Only Firefox 128.0 lacked CSS `@scope`.
- `/cases/menu/{framework}?case=edge&open=true&dir={ltr|rtl}` opened without page scripts in the 280 × 280 CSS px iframe. The [Menu checks](https://github.com/SkrOYC/ui-m3e-sdk/blob/c65d3ad1e4f0dea69c18c3644a8dbc7145076d52/conformance/cloud/checks.ts) required an unscaled frame at the top-level viewport origin. WebDriver wheel input scrolled the popup and exposed the last action. The runner then scrolled each of six actions into view and verified its bounds and visibility while the popup and trigger stayed in place. At each action’s center, the parent document had to hit the iframe and the child document had to hit the action or a descendant. All three Linux floors lacked the combined anchor positioning and `anchor-scope` support and exercised the generated compact fallback in both directions.
- `/fixtures/buttons-{framework}` supplied the Compose Button (`button#primary-action`). Within each session, all three nonblank screenshots matched exactly in dimensions and decoded RGBA pixels using available platform fonts. This single comparison leaves the reviewed baselines unchanged and establishes no cross-browser pixel match.

### Remaining proof

Full native First Tier Release Gate behavior and picture coverage remains open in every browser. Desktop Safari 17.6–18.x still lacks native fallback evidence. Only the measured Linux floor versions establish compact fallback reachability. Intermediate releases without `anchor-scope` remain unmeasured. Current and floor device coverage remains open for Chrome, Edge and Firefox on Android and iOS/iPadOS and Safari on iOS/iPadOS. Firefox ESR applicability remains with Stage 1 and the owner.

## Retired mobile Safari pilot on 2026-12-29

**No mobile Menu case passed.** OD-06 mobile browser coverage and OD-10 compact Menu reachability remain open. The pilot used an iPhone 16 Simulator, with no physical device measurements.

On `macos-15` (Arm), [run 52522302447, attempt 2](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52522302447/attempts/2) used the [workflow at `811bd8e`](https://github.com/SkrOYC/ui-m3e-sdk/blob/811bd8e904cf381960acd10392bfb9287f1bf092/.github/workflows/browser-verification.yml) with the manual `ios` input enabled. [Job 162497098186](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52522302447/job/162497098186) confirmed the page load and negotiated Safari 18.5 on iOS 18.5. The first case measured the script-blocked Svelte Menu in a left-to-right `280 × 280` CSS px frame. SafariDriver completed the mouse drag from 90% of the popup height to `y = 5` in 1,242 ms. The next `POST session/{id}/execute/async` and cleanup `DELETE session/{id}` timed out. The runner could not confirm a trusted `touchstart`, scrolling or last-action reachability.

Earlier touch gestures reached the same failure on Safari 18.5 with iOS 18.5 on Arm in run [52515044214](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52515044214) at [`ebeaec7`](https://github.com/SkrOYC/ui-m3e-sdk/commit/ebeaec7739d9085285f2c68c15c3ee58e9affcc6) and Safari 18.6 with iOS 18.6 on Intel in run [52516508141](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52516508141) at [`e264ba2`](https://github.com/SkrOYC/ui-m3e-sdk/commit/e264ba2874cf01edde8c05799e4dc59aff0cf3ee). Intel runs [52519057389](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52519057389) and [52520744625](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52520744625) at [`5ad33ae`](https://github.com/SkrOYC/ui-m3e-sdk/commit/5ad33ae67ffd2f4a99e089c1f63ca06e2ac16263) failed earlier with HTTP 500 during session creation, before the drag. The workflow at the end of that pilot ran only the seven desktop targets.

## Original MEW-Q001 measurements

The [browser verification workflow](../../.github/workflows/browser-verification.yml) passed 36 checks in pull request run [52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608) on 2026-12-29 at 00:46:40–00:48:01 UTC. The `pull_request` head was `ee483cc2a962b4876210993ec1d9518ff192f366`. The job checked out `00830c8e73f6cb0507b4040229270415f5775294`, which had the same tree. Push run [52446051185](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051185) on `master` at `077e715d7ad2bb03c7999f43376d740d887dc08c` confirmed the same 36 results.

The table records the pull request sessions. Installed versions identify the tested binaries. A runner image alone cannot establish the vendor's current version. Each job ran `bun run --no-env-file conformance/cloud/run.ts <browser>` against Vite 8.4.3 at `http://127.0.0.1:4173/`.

| Target | Job & Artifact | Runner Image & OS | Browser Identity | WebDriver Identity | Result |
| --- | --- | --- | --- | --- | --- |
| Desktop Safari | [`safari` (`162152008941`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152008941) / `browser-verification-safari` | `macos-26` (`macos26 / 20261215.0569.1`), macOS `26.7.3` (`25G342`) | `Safari 27.2` (session `Safari 27.2 on macOS`) | `safaridriver` `Included with Safari 27.2 (21625.2.8.18.4)` | **12/12 PASS** |
| Desktop Firefox (mainline floor) | [`firefox` (`162152009297`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009297) / `browser-verification-firefox` | `ubuntu-24.04` (`ubuntu24 / 20261129.29.1`), `Ubuntu 24.04.5 LTS` | `Mozilla Firefox 128.0` (session `firefox 128.0 on linux`, SHA-256 `dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d`) | `geckodriver 0.37.1 (300705c65d1b 2026-07-17 09:25 +0000)` (SHA-256 `e815130ea95983e162ae91843b48d3a3ce991735635fce83a647afde21e09f7e`) | **12/12 PASS** |
| Desktop Microsoft Edge | [`edge` (`162152009515`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009515) / `browser-verification-edge` | `ubuntu-24.04` (`ubuntu24 / 20261129.29.1`), `Ubuntu 24.04.5 LTS` | `Microsoft Edge 158.0.4370.45` (session `MicrosoftEdge 158.0.4370.45 on linux`) | `Microsoft Edge WebDriver 158.0.4370.45 (b68f961247905cbca598f78f879145c09aacc1cf)` | **12/12 PASS** |

### Firefox floor derivation

On `2026-12-28`, the 30-month `NFC-05` window begins on `2024-06-28`. The [Mozilla release history](https://product-details.mozilla.org/1.0/firefox.json) identifies the mainline floor.

- Firefox `127.0` (`2024-06-11`), `127.0.1` (`2024-06-19`), and `127.0.2` (`2024-06-25`) fall before `2024-06-28`.
- **Firefox `128.0`** (released `2024-07-09`) is the oldest mainline Firefox release on or after `2024-06-28`.
- The [official archive checksum](https://archive.mozilla.org/pub/firefox/releases/128.0/SHA256SUMS) for `linux-x86_64/en-US/firefox-128.0.tar.bz2` was `dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d`, verified in-job (`firefox-128.0.tar.bz2: OK`).

### Exact `280 × 280` CSS viewport enforcement

During initial verification (run `52418572447` on `e7a6149`), top-level W3C WebDriver `setWindowRect` was clamped by browser minimum-width policies to `450 × 280` in Firefox `128.0` and `336 × 280` in Safari `27.2`. Commit `296c4e8` replaced top-level window resizing with a same-origin `/__viewport__?width=280&height=280&src=...` iframe host on `conformance/cloud/script-block-proxy.ts` paired with W3C WebDriver `switchToFrame(0)`. In run `52419641608`, all three browsers measured `280x280` inside the script-blocked Menu document.

### Scope of the original 12 checks per browser

For each of `svelte`, `react`, and `web`, the [original runner](https://github.com/SkrOYC/ui-m3e-sdk/blob/077e715d7ad2bb03c7999f43376d740d887dc08c/conformance/cloud/run.ts) exercised four cases.

- `/fixtures/{framework}` checked Button accessibility and touch targets.
- `/cases/loading-indicator/{framework}?motion=full` checked server equivalence and nearest-region motion from full to reduced and back. Firefox 128.0 passed without CSS `@scope`. Safari 27.2 and Edge 158.0.4370.45 supported it. Earlier push run [47173499379](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379) at `40b85fc` passed all three no-`@scope` motion checks in Firefox 127.0, outside the later window.
- `/cases/menu/{framework}?case=edge&open=true&dir={ltr|rtl}` ran twice with page scripts blocked. Firefox 128.0 lacked `anchor-scope` and exercised the generated compact fallback. Safari and Edge took the anchored path. The [original check](https://github.com/SkrOYC/ui-m3e-sdk/blob/077e715d7ad2bb03c7999f43376d740d887dc08c/conformance/cloud/checks.ts) set `scrollTop`, called `scrollIntoView()` and compared six action rectangles with the popup and viewport. It checked stable trigger and popup geometry. User scrolling and hit targets remained unverified even when all six direction and framework combinations passed.

### Separate hosted CI evidence

[CI run 52446051260](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52446051260) at `077e715` passed `pnpm conformance` and `pnpm conformance:oldest`. These hosted Playwright suites include fixture behavior and picture comparisons in Chromium, Firefox, WebKit and the oldest Chromium project (125). They provide no independent proof of native Safari, branded Chrome or Edge, or a particular vendor Firefox release. `pnpm test` runs Vitest without browsers.

## NFC-05 gaps at the original revision

| Browser | Desktop | Mobile |
| --- | --- | --- |
| Chrome | Current and oldest unmeasured. Chromium 125 is separate evidence. | Current and oldest unmeasured. |
| Edge | Only the installed 158.0.4370.45 subset passed. Vendor-current and floor coverage remained incomplete. | Current and oldest unmeasured. |
| Firefox | Mainline floor 128.0 subset passed. The original report identified 162.0.2 as current. That version was unmeasured. Stage 1 and the owner must decide ESR applicability (115.47.0esr and 153.9.0esr). | Current and oldest unmeasured. |
| Safari | Only the 27.2 subset passed. The 17.6 floor (2024-07-29) was unmeasured. | Current and oldest unmeasured on iOS and iPadOS. |

The original WebDriver jobs ran no picture comparisons or full First Tier Release Gate suites. OD-10 tracks fallback behavior without `anchor-scope` in Chrome and Edge 125–130, Firefox 127–146 and Safari 17.6–18.x. The historical Firefox 128.0 geometry results alone cannot establish user reachability across these versions.
