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
- Parity is checked by comparing each framework's Parts and accessibility tree. One picture baseline per case and browser serves all three frameworks. Pictures are produced only inside devenv and kept in the repository.
- The Component Family review compares actual renders with the dated official Material visuals. Complete that comparison before accepting a new picture baseline as evidence of the intended appearance. Parity tests then compare the adapters against the reviewed result. The [review method](../guidelines.md#review-material-3-expressive-fidelity) covers scope, motion, and gaps.
- The oldest Chromium comes from a second nixpkgs input and is driven by the same Playwright through its executable path, as `SPK-MEW-OD003` did. Each Release picks the Chromium version at the start of NFC-05's window.
- Separate Edge verification is a known coverage limitation. The native-browser investigation must measure the Firefox floor and real desktop Safari through WebDriver against runner-local fixtures. Record the negotiated versions and identify the older Safari, mobile, and other NFC-05 cases the runners can exercise.
- Hold affected promotion and publishing when required browser evidence is missing. Route gaps and measured alternatives to the owner and Stage 3. Keep BrowserStack outside the schedule under M9.
- Checks that need no browser run in Vitest.
- A launch option that only one engine accepts, such as a Firefox preference or a Chromium flag, goes in its own top-level test file. That file imports the shared case module and skips the other projects, because launch options are worker-scoped. Examples are `conformance/cases/loading-indicator/no-scope.test.ts` and `conformance/cases/menu/no-anchor.test.ts`. Recorded as built in the merged EPIC-K code (pull request #15) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03.
- The branch-triggered probe in `.github/workflows/browser-coverage-probe.yml` serves the fixtures on each runner and runs `pnpm conformance:cloud` against them. Safari uses the runner image's bundled `safaridriver` after `sudo safaridriver --enable`. The Firefox floor comes from the Mozilla archive build and geckodriver from its GitHub release, each checked against a SHA-256 pinned in the workflow before extraction. The guidelines hold how the probe provisions its tools and keeps its logs. Recorded as built in the merged EPIC-L code (pull request #14) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03. The workflow's only trigger is a push to `feat/epic-l-actions-browser-probe`. That branch was deleted at merge, so the workflow is inert on the default branch. EPIC-Q retires it (MEW-Q002) once `browser-verification.yml` replaces it. Whether this route serves the supported-browser Release Gate stays open under OD-06.

## Alternatives considered

- **Opus and Codex designs** converged on the runner and on a separate oldest-browser project. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted.
- A separate lockfile for the oldest browsers: unnecessary, because the spike drove the old Chromium with the current Playwright.
- The in-browser test mode: its picture assertion is experimental (U14).

## Consequences

The family reviews record existing picture and Parity coverage. A service inventory or runner image description supports the probe setup. Passing browser results require observed sessions.

The Text Field fixture uses a native-size alpha mask derived from its checked-in SVG. The original vector mask intermittently changed four antialiased pixels in Chromium 125. All 18 reproducer repeats passed with the derived mask. The observed Card WebKit difference came from the native disclosure marker. The fixture reserves a fixed marker width and retains native disclosure behavior. Both checks compare the exact decoded pixels, with earlier evidence images retained. [Text Field measurements](../../evidence/MEW-O002/observations.md) · [Card disclosure measurements](../../evidence/MEW-O004-disclosure/observations.md)

The probe measured two desktop targets on GitHub-hosted runners against runner-local fixtures. [SPK-MEW-L002](../../spikes/SPK-MEW-L002.md)

| Run | Head | Safari 27.2, `macos-26`, bundled `safaridriver` | Firefox 127.0, `ubuntu-24.04`, geckodriver 0.37.1, CSS `@scope` unavailable |
| :--- | :--- | :--- | :--- |
| [47082876252](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252) | `3265fe2`, before MEW-K002 | 6 of 6 checks passed | The 3 button checks passed. The 3 Loading Indicator checks failed on reduced region motion, reproducing LOADING-INDICATOR-03. |
| [47173499379](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379) | `40b85fc`, rebased on MEW-K002, the same tree as merged `d19c2b0` | 6 of 6 checks passed | 6 of 6 checks passed |

OD-06 stays open for the owner's ruling. SPK-MEW-L002 recommends this route for current desktop Safari and the desktop Firefox floor, with the floor recomputed for each Release date. Picture comparison and the full applicable Release Gate behavior remain due on both measured targets.

These NFC-05 cases have no measured route. Each waits on the owner for a route or an approved limitation before the supported-browser Release Gate:

- The oldest desktop Safari in the window, 17.6 on the probe date, which no hosted runner image offers
- Mobile Safari, Chrome, Edge, and Firefox
- Desktop Edge
- Current desktop Firefox on a hosted runner

Whether Firefox Extended Support Releases count toward the NFC-05 floor is pending in Stage 1. Until it rules, the probe uses the first mainline release on or after the window start, Firefox 127.0 for 2026-12-03. Report a Safari WebDriver session lost mid-run as a runner result, not a failed check ([runner-images issue 14585](https://github.com/actions/runner-images/issues/14585)).
