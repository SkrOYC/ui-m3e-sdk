# GitHub Actions browser coverage probe

## Effort budget

- **Budget:** 2 story points for the smallest browser sessions that can establish the coverage route.
- **Spent:** 2 story points. One hosted run, zero reruns, and no cuts to the two-target probe.

## Question

- **Owner:** MEW-L002, the spike assigned to provide closure evidence for OD-06. [Epic ticket](../tasks/epics/EPIC-L-actions-browser-probe.yaml)
- **Decision this spike must produce:** Identify which GitHub Actions runner and driver combinations can verify real desktop Safari and the required Firefox floor, and which NFC-05 cases remain due.
- **Enough evidence:** Observe at least one in-page check through a WebDriver session per required target and record the negotiated browser and version.

## Context and objective

- **Triggering upstream file or section:** The owner selected GitHub Actions as the available environment. MEW-L002 replaces the archived MEW-H007 separate provider route. [Decision register](../reports/open-decisions.yaml) · [Owner ruling M9](../reports/2026-12-03-interview-tasks.md#owner-rulings) · [Archived provider probe](SPK-MEW-H007.md)
- **Target:** Drive native desktop Safari and the Firefox release floor against runner-local fixtures. Record actual versions, fixture reachability, and uncovered browser cases. [Browser verification decision](../tech-spec/adrs/ADR-0008-conformance-and-browsers.md) · [Early grounding](../tech-spec/guidelines.md#early-grounding)
- **Archetype / surface:** Library/SDK. The probe runs shared in-page Release Gate checks for Svelte, React, and Web Components through `pnpm conformance:cloud`. [WebDriver runner](../../conformance/cloud/README.md)

## Codebase baseline

- **State today:** EPIC-H delivered the in-page WebDriver runner. It reuses the Playwright button accessibility and touch-target checks and the Loading Indicator server-equivalence check. It also checks nested region motion. MEW-H003 passed these checks in local Chromium 125 and observed the reduced-motion failure in local Firefox 157.0 with CSS `@scope` disabled. [WebDriver runner](../../conformance/cloud/README.md) · [Local browser observations](../evidence/MEW-H003/observations.md)
- **Discovered constraints:** NFC-05 requires behavior checks and picture comparison for current versions and the oldest releases within the thirty-month window before the Release. The existing Playwright route runs Chromium, Firefox, WebKit, and an oldest Chromium project. Separate Edge verification is a known limitation. Native Safari and the Firefox floor require separate evidence. [NFC-05](../prd/constraints.yaml#L38) · [ADR-0008](../tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

## Decisive pilot or probe

- **Revision and environment:** The “Native browser coverage probe” run was created on 2026-12-03 at `10:07:21 UTC` and last updated at `10:15:05 UTC`. Its head matches the approved MEW-L001 commit `3265fe2a733d0ea6ee23dcc0d280ca7d4607843e`. The workflow ran on the `push` of `3265fe2` to `feat/epic-l-actions-browser-probe`. The M1 milestone review later approved that commit unchanged, so this run is the run of the reviewed head. The workflow uses that branch filter and runs independently of pull requests, the default branch, and release credentials. [Workflow run 47082876252](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252) · [Workflow source](../../.github/workflows/browser-coverage-probe.yml) · [GitHub Actions push event](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#push)
- **Public interface and command:** Each job built the fixture dependencies, started Vite and its driver on the runner, and waited for the WebDriver `/status` endpoint and `/fixtures/web`. The workflow ran `pnpm conformance:cloud safari` or `pnpm conformance:cloud firefox`, which invokes `conformance/cloud/run.ts`. [Workflow source](../../.github/workflows/browser-coverage-probe.yml) · [Runner source](../../conformance/cloud/run.ts)
- **Expected observation:** Each driver opens the required session, negotiates the expected browser and platform or version, and returns an in-page check result from a runner-local fixture. A missing session would leave the browser obligation outstanding and require recording the target, setup, steps, and observed failure or unavailability for Stage 3 and the owner. [Epic ticket](../tasks/epics/EPIC-L-actions-browser-probe.yaml)
- **Observed result:** Both sessions reached the fixtures and completed all six checks per target. GitHub Actions marked the workflow as failed because the Firefox check command exited with code `1`. Both jobs uploaded `probe.log`, `driver.log`, and `fixture.log` in their respective `browser-coverage-probe-safari` and `browser-coverage-probe-firefox` artifacts. The Safari `driver.log` is empty (0 bytes) because `safaridriver` wrote nothing to stdout or stderr during the run. [Run summary and artifacts](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252)

### Target results

In each row, Vite served the base URL on the same runner as the browser. The button pages were `fixtures/{svelte,react,web}`, and the motion pages were `cases/loading-indicator/{framework}?motion=full` for the same three frameworks.

| Target and job | Runner label and image (`ImageOS / ImageVersion`) | OS | Installed and negotiated browser | Driver | Fixture base | CSS `@scope` | In-page results | Job duration and conclusion |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Current desktop Safari, [144171107979](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107979) | `macos-26` (Arm64), `macos26 / 20261123.0526.1` | macOS 26.7.2 (25G332) | Installed Safari 27.2. Negotiated Safari 27.2 with `platformName` set to `macOS`. | Bundled `safaridriver` 27.2 (21625.2.8.18.4) | `http://127.0.0.1:4173/` | Supported | Svelte, React, and Web Components each passed the button and Loading Indicator checks (6/6). | 1 min 13 sec, success (`10:13:15–10:14:28 UTC`) |
| Desktop Firefox mainline floor, [144171107652](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107652) | `ubuntu-24.04` (x64), `ubuntu24 / 20261122.23.1` | Ubuntu 24.04.5 LTS | Installed Mozilla Firefox 127.0 from the Linux x86-64 archive. Negotiated Firefox 127.0 on Linux. | Downloaded geckodriver 0.37.1 (300705c65d1b) | `http://127.0.0.1:4173/` | Unavailable | Svelte, React, and Web Components each passed the button check and failed the Loading Indicator check (3/6). | 47 sec, failure (`10:14:16–10:15:03 UTC`) |

### Decisive log lines

Safari `probe.log` in [job 144171107979](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107979). The excerpt starts at the WebDriver line and omits the runner and version banners shown in the target results table.

```text
WebDriver safari: Safari 27.2 on macOS
PASS svelte button accessibility and touch target
PASS svelte Loading Indicator server equivalence and region motion (CSS @scope supported)
PASS react button accessibility and touch target
PASS react Loading Indicator server equivalence and region motion (CSS @scope supported)
PASS web button accessibility and touch target
PASS web Loading Indicator server equivalence and region motion (CSS @scope supported)
```

Firefox `probe.log` in [job 144171107652](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107652). The excerpt leaves out the runner banner, the browser and driver version banners, the geckodriver license text, the fixture URL and command echo, and the final pnpm exit line, and `…` marks each gap between quoted lines.

```text
firefox-127.0.tar.bz2: OK
…
geckodriver-v0.37.1-linux64.tar.gz: OK
…
WebDriver firefox: firefox 127.0 on linux
PASS svelte button accessibility and touch target
FAIL svelte Loading Indicator server equivalence and region motion (CSS @scope unavailable)
  Reduced region motion should use only the fade. Observed ui-m3e-loading-indicator-morph, ui-m3e-loading-indicator-turn, ui-m3e-loading-indicator-revolve.
PASS react button accessibility and touch target
FAIL react Loading Indicator server equivalence and region motion (CSS @scope unavailable)
  Reduced region motion should use only the fade. Observed ui-m3e-loading-indicator-morph, ui-m3e-loading-indicator-turn, ui-m3e-loading-indicator-revolve.
PASS web button accessibility and touch target
FAIL web Loading Indicator server equivalence and region motion (CSS @scope unavailable)
  Reduced region motion should use only the fade. Observed ui-m3e-loading-indicator-morph, ui-m3e-loading-indicator-turn, ui-m3e-loading-indicator-revolve.
```

The Firefox failures reproduce the known component defect LOADING-INDICATOR-03, expected on this base because its repair is not on it. WebDriver reached each fixture and returned the failing in-page result. MEW-H003 observed the same failure in Firefox 157.0 with `@scope` disabled. The sibling repair MEW-K002 is outside the reviewed base. The wave lead's post-rebase run re-measures this check. [Local browser observations](../evidence/MEW-H003/observations.md) · [LOADING-INDICATOR-03 record](../../reference/reviews/loading-indicator.md) · [Sibling repair ticket](../tasks/epics/EPIC-K-confirmed-expressive-repairs.yaml)

### Firefox floor selection

The thirty-month boundary for the 2026-12-03 probe is 2024-06-03. Firefox 127.0, released on 2024-06-11, is the first mainline release on or after that boundary. The workflow checked the SHA-256 digests of the Mozilla archive build and geckodriver 0.37.1 before extraction. [Mozilla release history](https://product-details.mozilla.org/1.0/firefox.json) · [Firefox archive checksums](https://archive.mozilla.org/pub/firefox/releases/127.0/SHA256SUMS) · [geckodriver release](https://github.com/mozilla/geckodriver/releases/tag/v0.37.1) · [Driver support table](https://firefox-source-docs.mozilla.org/testing/geckodriver/Support.html)

The Firefox 127 release tag defaults `layout.css.at-scope.enabled` to `false`. Firefox 146 enables it by default. The workflow set no preference, and the fixture reported CSS `@scope` unavailable. [Firefox 127 preferences](https://github.com/mozilla-firefox/firefox/blob/FIREFOX_127_0_RELEASE/modules/libpref/init/StaticPrefList.yaml) · [Firefox 146 preferences](https://github.com/mozilla-firefox/firefox/blob/FIREFOX_146_0_RELEASE/modules/libpref/init/StaticPrefList.yaml) · [Firefox job](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107652)

### Remaining NFC-05 cases

The probe measured behavior on two desktop targets. Picture comparison and full applicable Release Gate behavior evidence remain due for both. The table uses the probe date for the current and oldest-in-window versions. [NFC-05](../prd/constraints.yaml#L38) · [ADR-0008](../tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

| Browser | Device | Version target | Hosted probe | Evidence elsewhere | Still due |
| --- | --- | --- | --- | --- | --- |
| Chrome | Desktop | Current | Unattempted | ADR-0008 documents Playwright Chromium. | Verify the required Chrome version and record Release Gate evidence. |
| Chrome | Desktop | Oldest in window | Unattempted | ADR-0008 documents a separate oldest Chromium input. MEW-H003 measured Chromium 125 locally. | Select the Release-date floor and verify the required Chrome version. |
| Chrome | Mobile | Current | Unattempted | No mobile Chrome evidence in these sources. | Verify current Chrome on Android. |
| Chrome | Mobile | Oldest in window | Unattempted | No mobile Chrome evidence in these sources. | Select and verify the Chrome floor on Android. |
| Edge | Desktop | Current | Unattempted | ADR-0008 records the separate Edge limitation. Ubuntu documents an Edge driver. | Measure current Edge and record Release Gate evidence. |
| Edge | Desktop | Oldest in window | Unattempted | ADR-0008 records the separate Edge limitation. | Select and verify the desktop Edge floor. |
| Edge | Mobile | Current | Unattempted | No mobile Edge evidence in these sources. | Verify current mobile Edge. |
| Edge | Mobile | Oldest in window | Unattempted | No mobile Edge evidence in these sources. | Select and verify the mobile Edge floor. |
| Firefox | Desktop | Current | Unattempted | ADR-0008 documents Playwright Firefox. MEW-H003 measured Firefox 157.0 locally with CSS `@scope` disabled. | Verify current Firefox 161.0.1. The documented image Firefox 160.0.1 was also unattempted. |
| Firefox | Desktop | Oldest in window | Measured in Firefox 127.0 mainline (3/6 checks passed) | The local Firefox 157.0 run reproduced the reduced-motion defect. | Re-measure after MEW-K002, verify the floor for the Release date, and have Stage 1 (owner of NFC-05) and the owner resolve the ESR reading, then apply it in Stage 3. |
| Firefox | Mobile | Current | Unattempted | No mobile Firefox evidence in these sources. | Verify current mobile Firefox. |
| Firefox | Mobile | Oldest in window | Unattempted | No mobile Firefox evidence in these sources. | Select and verify the mobile Firefox floor. |
| Safari | Desktop | Current | Measured in native Safari 27.2 (6/6 checks passed) | ADR-0008 documents Playwright WebKit. | Complete the applicable behavior checks and picture comparison on the required version. |
| Safari | Desktop | Oldest in window | Unattempted | Apple lists Safari 17.6, released 2024-07-29, as the first Safari release in the window. Hosted image inventories do not offer it. | Establish an older Safari route and verify the Release-date floor. |
| Safari | Mobile | Current | Unattempted | No mobile Safari evidence in these sources. | Verify current mobile Safari. |
| Safari | Mobile | Oldest in window | Unattempted | Apple lists Safari 17.6 for iOS 17.6 and iPadOS 17.6. | Select and verify the mobile Safari floor. |

Safari ships with macOS. The documented macOS 15 and macOS 26 Arm64 images both carry Safari 27.2, and GitHub retired macOS 14. No available hosted image offers the probe-date floor, Safari 17.6. The Edge driver on `ubuntu-24.04` is also an inventory entry. This run measured only the versions in the target results table. [Apple security releases](https://support.apple.com/en-us/100100) · [Safari 17.6 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-17_6-release-notes) · [Hosted image inventory](https://github.com/actions/runner-images/blob/main/README.md) · [macOS 15 Arm64](https://github.com/actions/runner-images/blob/main/images/macos/macos-15-arm64-Readme.md) · [macOS 26 Arm64](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md) · [Ubuntu 24.04](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md)

Firefox 115 Extended Support Release (ESR) updates fall inside the window. Mozilla lists 115.12.0esr on 2024-06-11 and 115.46.0esr on 2026-11-24, so the 115 ESR line was still receiving updates at probe time. This probe used the mainline floor. Stage 1, which owns the NFC-05 wording, and the owner must decide whether NFC-05 also requires an ESR target. Stage 3 then applies the answer to ADR-0008 and the probe. [Mozilla release history](https://product-details.mozilla.org/1.0/firefox.json) · [Current Firefox and ESR versions](https://product-details.mozilla.org/1.0/firefox_versions.json)

## Options and trade-offs

- **Drive the in-page checks on GitHub Actions runners.** The probe reached 2 of 2 attempted targets. Safari passed 6 of 6 checks. Firefox passed 3 of 6, with all three failures attributable to LOADING-INDICATOR-03. The documented image inventory leaves the older Safari route open. [Decision register](../reports/open-decisions.yaml) · [Workflow run](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252)
- **Wait for access to a separate browser service.** A service might reach older Safari and mobile targets. Access is unavailable on the project schedule, and this probe measured zero targets on a separate service. Actual browser versions and fixture reachability would still need measurement. [Decision register](../reports/open-decisions.yaml) · [Owner ruling M9](../reports/2026-12-03-interview-tasks.md#owner-rulings)
- **Safari runner risks.** Issue 14585 documents mid-run WebDriver session loss on Arm64. This run completed the Safari checks without session loss. GitHub annotated the job with a warning about potentially longer Arm64 queue times due to capacity. Issue 15262 documents session creation trouble on `macos-26-intel`. This probe used Arm64. [Safari job](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252/job/144171107979) · [Issue 14585](https://github.com/actions/runner-images/issues/14585) · [Issue 15262](https://github.com/actions/runner-images/issues/15262)
- **Firefox floor drift.** The Firefox 127.0 selection applies through 2026-12-11. The next boundary change, on 2026-12-12, moves the floor to Firefox 127.0.1, released on 2024-06-19. Recompute the floor for subsequent Release dates. [Mozilla release history](https://product-details.mozilla.org/1.0/firefox.json) · [NFC-05](../prd/constraints.yaml#L38)

## Recommendation

- **Chosen option:** Recommend “Drive the in-page checks on GitHub Actions runners” for current desktop Safari on `macos-26` with bundled SafariDriver, and for the NFC-05 desktop Firefox mainline floor on `ubuntu-24.04` with the checksummed Mozilla archive build and geckodriver 0.37.1. Recompute the Firefox floor for each Release date. [Decision register](../reports/open-decisions.yaml)
- **Why it fits:** Both routes negotiated the required browser and returned in-page results against runner-local fixtures. Keep every uncovered matrix case outstanding and route it to Stage 3 and the owner. OD-06 and the disposition of ADR-0008 and ADR-0009 remain open pending Stage 3 review and the owner's ruling. [Target results](#target-results) · [Remaining NFC-05 cases](#remaining-nfc-05-cases)
- **Rejected options:** Waiting for a separate browser service adds an access dependency for the two measured targets. [Decision register](../reports/open-decisions.yaml)

## Downstream impact

- **ADRs to write or update:** Stage 3 uses these results to align ADR-0008 and ADR-0009. [ADR-0008](../tech-spec/adrs/ADR-0008-conformance-and-browsers.md) · [ADR-0009](../tech-spec/adrs/ADR-0009-releases-and-compatibility.md)
- **Tickets unblocked:** The spike informs full verification in MEW-Q001 and closes no tickets on its own. Local repairs and readiness measurements can continue while browser verification is outstanding. [MEW-Q001](../tasks/epics/EPIC-Q-first-tier-supported-browser-verification.yaml) · [Decision register](../reports/open-decisions.yaml)
- **Work still held:** The supported-browser Release Gate remains open for the uncovered cases and incomplete evidence in the matrix. Route those cases to Stage 3 and the owner. [Early grounding](../tech-spec/guidelines.md#early-grounding)
- **Register entry closed:** None. The recommended option for OD-06 is “Drive the in-page checks on GitHub Actions runners.” Closure awaits Stage 3 and the owner. [Decision register](../reports/open-decisions.yaml)
- **Tickets to add or split:** Candidates for Stage 3 and the owner are an older Safari route, a mobile Safari simulator probe, and separate Edge verification. The Firefox ESR reading goes to Stage 1 and the owner; Stage 3 then applies the answer to ADR-0008 and the probe.
- **Spec edits required:** Stage 3 handles any spec edits. This spike changes only the report.
