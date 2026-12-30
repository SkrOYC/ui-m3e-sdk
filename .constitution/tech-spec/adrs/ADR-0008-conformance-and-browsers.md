---
id: ADR-0008
status: accepted
date: "2026-11-29"
certainty: open
decision: OD-06
---
# ADR-0008 Conformance and browsers

## Context

Release Gates are framework-neutral checks run against every adapter and given to teams (C10), in real browsers (T4, T18). GitHub Actions is the available environment for the native browser investigation under OD-06 and M9. [Tasks interview](../../reports/2026-12-03-interview-tasks.md#owner-rulings)

## Decision

- Playwright Test, at the nixpkgs driver version, drives server-rendered fixture pages for each Launch Framework, plus one mixed page, in Chromium, Firefox, and WebKit.
- The checks live in the `testing` package and run inside the page, so a team runs the same code on its own screens.
- One check compares server markup, with script blocked, against the settled activated markup for every case. It runs again on every Foundation Library upgrade.
- Parity is checked by comparing each framework's Parts and accessibility tree. One picture baseline per case and browser serves all three frameworks. Reviewed baseline pictures are produced only inside devenv and kept in the repository.
- The Component Family review compares actual renders with the dated official Material visuals. Complete that comparison before accepting a new picture baseline as evidence of the intended appearance. Parity tests then compare the adapters against the reviewed result. The [review method](../guidelines.md#review-material-3-expressive-fidelity) covers scope, motion, and gaps.
- The oldest Chromium comes from a second nixpkgs input and is driven by the same Playwright through its executable path, as `SPK-MEW-OD003` did. Each Release picks the Chromium version at the start of NFC-05's window.
- The [hosted workflow](../../../.github/workflows/browser-verification.yml) measures native desktop Safari and the floor and current releases of Chrome for Testing, Edge and mainline Firefox through WebDriver. Recompute the NFC-05 window at Release. Stage 1 still needs to determine Firefox ESR applicability.
- Hold affected promotion and publishing when required browser evidence is missing. Route gaps and measured alternatives to the owner and Stage 3. Keep BrowserStack outside the schedule under M9.
- Checks that need no browser run in Vitest.
- A launch option that only one engine accepts, such as a Firefox preference or a Chromium flag, goes in its own top-level test file. That file imports the shared case module and skips the other projects, because launch options are worker-scoped. Examples are `conformance/cases/loading-indicator/no-scope.test.ts` and `conformance/cases/menu/no-anchor.test.ts`. Recorded as built in the merged EPIC-K code (pull request #15) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03.
- The [native browser workflow](../../../.github/workflows/browser-verification.yml) runs only by manual dispatch. Select the seven standard desktop jobs (default), the 26 archived Linux builds or one iOS simulator per dispatch. Runs on the same ref use separate concurrency keys for each choice. See the [verification instructions](../guidelines.md#verification) for inputs and evidence.

## Alternatives considered

- **Opus and Codex designs** converged on the runner and on a separate oldest-browser project. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted.
- A separate lockfile for the oldest browsers: unnecessary, because the spike drove the old Chromium with the current Playwright.
- The in-browser test mode: its picture assertion is experimental (U14).

## Consequences

The family reviews record existing picture and Parity coverage. A service inventory or runner image description supports the probe setup. Passing browser results require observed sessions.

[EPIC-S and EPIC-V](../../reports/2026-12-28-reconciliation-2.yaml) established two fixture conventions. FAB, Button Group, Checkbox, List and Progress Indicator keep their preview implementations, styles, adapters and tests under [conformance/cases](../../../conformance/cases/), outside package contents. Each family supplies `server.ts` and `client.ts` for fixture routing pending MEW-T001.

The [Menu](../../../conformance/cases/menu/menu.test.ts) and [Dialog](../../../conformance/cases/dialog/release-gates.test.ts) tests poll from the runner with synchronous page evaluations until presentation animations settle before exact screenshots or touch checks. This also works with page scripts blocked. Pixel comparisons and touch sampling are unchanged.

The Text Field fixture uses a native-size alpha mask derived from its checked-in SVG. The original vector mask intermittently changed four antialiased pixels in Chromium 125. All 18 reproducer repeats passed with the derived mask. The observed Card WebKit difference came from the native disclosure marker. The fixture reserves a fixed marker width and retains native disclosure behavior. Both checks compare the exact decoded pixels, with earlier evidence images retained. [Text Field measurements](../../evidence/MEW-O002/observations.md) · [Card disclosure measurements](../../evidence/MEW-O004-disclosure/observations.md)

MEW-Q002 retired `browser-coverage-probe.yml`. The [original probe](../../spikes/SPK-MEW-L002.md) reproduced the Firefox 127.0 region-motion failure in [47082876252](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252). [47173499379](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379) at `40b85fc` passed after MEW-K002. The replacement `browser-verification.yml` passed 12 checks each in Safari 27.2, Firefox 128.0 and Edge 158.0.4370.45 in [pull request run 52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608). Its test merge `00830c8` had the same tree as head `ee483cc`. Programmatic scrolling established Menu geometry only. The [hidden-overflow control](../../evidence/MEW-Q001/observations.md) showed that the old check passed even when wheel input failed.

The expanded workflow passed 91 of 91 checks in both [52513225528](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52513225528) at `ad4cbb2` and [52519051302](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52519051302) at `5ad33ae`. The [browser verification report](../../../reference/reviews/browser-verification.md) records versions and gaps for the 2026-12-29 window. After the initial scroll correction, [run 52557422608](../../evidence/MEW-Q001/observations.md#integrated-desktop-verification) at `f5ce692` passed all 91 checks. Each desktop session ran 12 behavior checks and one picture comparison. The [launcher](../../../conformance/cloud/hosted.sh) verifies paired Linux browser and driver downloads, replacing the original runner-provided Edge, and uses bundled Safari on macOS.

- Firefox 128.0 passed Loading Indicator nearest-region motion without CSS `@scope`. It joined Chrome and Edge 126 in exercising the generated compact Menu fallback without combined anchor positioning and `anchor-scope` support.
- The static `/__viewport__` host isolates the compact viewport from minimum window widths. The [runner](../../../conformance/cloud/checks.ts) waits for host and eager iframe load, checks the requested child URL, complete document, fixture and controls, and rejects document replacement during measurement. The frame must start at the viewport origin with 1× scale. With page scripts blocked, each adapter renders an initially open Menu in 280 × 280 CSS px in both inline directions. WebDriver wheel input at measured top-level coordinates must scroll the popup and reveal the final action. The runner then calls `scrollIntoView()` for each of six actions and checks bounds, visibility and stable popup and trigger positions. At each action’s center, the parent must hit the frame and the child must hit the action or a descendant.
- Within each session, nonblank Compose Button captures using platform fonts matched exactly in dimensions and decoded RGBA pixels across adapters. This establishes parity for one case only. Cross-browser appearance and reviewed picture baselines remain separate.

The iPhone 16 Simulator trials reached Safari 18.5 and 18.6. SafariDriver accepted input but timed out during the next check and session teardown. [The final trial](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52522302447/attempts/2) yielded no passing Menu case. Those SafariDriver trials left mobile coverage open.

The [Firefox text-only zoom test](../../../conformance/tests/button-text-zoom.test.ts) used a disposable profile. The control stayed 100 px wide as its text doubled. The [fixture](../../../conformance/fixtures/pilot.css) sized only its own glyphs to the Button Part. Unmarked SVGs kept their supplied sizes in both slots. [Button review](../../../reference/reviews/button.md#button-02-text-only-zoom)

The [Text Field fixture](../../../conformance/cases/text-field/fixture.css) uses 24 px and 48 px masks from the same pinned person SVG at 1× and 2× respectively. All 48 [local picture comparisons](../../evidence/MEW-W002/observations.md#failure-controls-and-corrections) passed.

With [Vitest](../../../vitest.config.ts) limited to two workers, the deterministic Theme properties finished within the existing five-second timeout with the same cases and seeds. [EPIC-W record](../../reports/2026-12-30-reconciliation.yaml)

On 2026-12-30 UTC at `093b576`, [standard run 52657946464](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657946464) passed 336 checks and [fallback run 52657954678](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657954678) passed 1,248. All 297 sets of three adapter pictures matched within their desktop session. Each set samples one state of one First Tier family. Matching pictures can share a visual defect and still require appearance review.

Separate Android 16 emulator probes covered Menu swipes and taps at `9bfae09` on December 29 and family states at `98420ad` on December 30 UTC. All 81 state changes passed and 24 of 27 picture sets matched.

In [Simulator run 52654412455](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52654412455) at `bd6110a`, Mobile Safari 26.5 passed nine of 12 Menu cases under checks that allowed transient overscroll. Two tap cases and one drag case failed, and a first-use prompt obscured one capture.

On 2026-12-30 UTC, [run 52657892525](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52657892525) at `093b576` used the installed xcodeproj 1.28.1 with Xcode 16.4 and 26.6. Mobile Safari 18.5 passed the warm-up and all 12 Menu cases, including stationary scroll checks. All eight picture sets matched. Both iOS 26.5 attempts timed out before the pilot opened.

Later that day, [run 52664784171](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52664784171) at `c9d3abf` passed all 12 Menu cases on the iOS 26.5 simulator. Six of eight picture sets matched. Two differed at the edge of the Outside control. The popup still covered its trigger before activation in both directions. Scrollbar persistence and physical device coverage remain open. [Simulator measurements](../../evidence/MEW-W002/safari.md) · [Browser review](../../../reference/reviews/browser-verification.md)

After [the capture code](../../../conformance/cloud/MenuTouch.swift) started reading the fixture dimensions from the host, [run 52670650864](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52670650864) at `63e43e1` passed all 12 Menu cases on the iOS 18.5 simulator. All 24 images matched the earlier iOS 18.5 captures pixel for pixel.

Hold EPIC-R for full applicable behavior and picture evidence, desktop Safari 17.6–18.x fallback coverage and the mobile device matrix. Keep the hosted route open under OD-06 and the generated fallback under OD-10 pending owner review. OD-11 and OD-12 remain independent holds with the current reset and placement rules unchanged.
