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
- The hosted browser verification workflow measures native desktop Safari, the desktop Firefox floor, and current desktop Microsoft Edge through WebDriver against runner-local fixtures. Older desktop Safari, older desktop Chrome and Edge, mobile browsers, and hosted picture comparisons remain known coverage limitations.
- Hold affected promotion and publishing when required browser evidence is missing. Route gaps and measured alternatives to the owner and Stage 3. Keep BrowserStack outside the schedule under M9.
- Checks that need no browser run in Vitest.
- A launch option that only one engine accepts, such as a Firefox preference or a Chromium flag, goes in its own top-level test file. That file imports the shared case module and skips the other projects, because launch options are worker-scoped. Examples are `conformance/cases/loading-indicator/no-scope.test.ts` and `conformance/cases/menu/no-anchor.test.ts`. Recorded as built in the merged EPIC-K code (pull request #15) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03.
- The hosted verification workflow in `.github/workflows/browser-verification.yml` (replacing the retired `.github/workflows/browser-coverage-probe.yml` in MEW-Q002) serves the fixtures on each runner and runs `pnpm conformance:cloud` against them on `workflow_dispatch`, on every `pull_request`, and on `push` to `master` touching `packages/`, `conformance/`, or the workflow file. Safari uses the `macos-26` image's bundled `safaridriver` after `sudo safaridriver --enable`; the Firefox floor comes from the Mozilla archive build and `geckodriver` from its GitHub release, each checked against a SHA-256 pinned in the workflow before extraction; current desktop Microsoft Edge uses the `ubuntu-24.04` image's preinstalled browser and `msedgedriver`. For the script-blocked `280 × 280` CSS px Menu fallback check, `conformance/cloud/script-block-proxy.ts` hosts the fixture in a same-origin `/__viewport__` iframe so browser minimum-width policies cannot clamp the viewport. The guidelines hold how the workflow provisions its tools and keeps its logs. Whether this route serves the supported-browser Release Gate stays open under OD-06.

## Alternatives considered

- **Opus and Codex designs** converged on the runner and on a separate oldest-browser project. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted.
- A separate lockfile for the oldest browsers: unnecessary, because the spike drove the old Chromium with the current Playwright.
- The in-browser test mode: its picture assertion is experimental (U14).

## Consequences

The family reviews record existing picture and Parity coverage. A service inventory or runner image description supports the probe setup. Passing browser results require observed sessions.

The Text Field fixture uses a native-size alpha mask derived from its checked-in SVG. The original vector mask intermittently changed four antialiased pixels in Chromium 125. All 18 reproducer repeats passed with the derived mask. The observed Card WebKit difference came from the native disclosure marker. The fixture reserves a fixed marker width and retains native disclosure behavior. Both checks compare the exact decoded pixels, with earlier evidence images retained. [Text Field measurements](../../evidence/MEW-O002/observations.md) · [Card disclosure measurements](../../evidence/MEW-O004-disclosure/observations.md)

The hosted workflow measured three desktop targets on GitHub-hosted runners against runner-local fixtures, superseding the two-target EPIC-L probe. [Browser verification report](../../../reference/reviews/browser-verification.md) · [SPK-MEW-L002](../../spikes/SPK-MEW-L002.md)

| Run | Head | Safari 27.2, `macos-26`, bundled `safaridriver` | Firefox floor, `ubuntu-24.04`, geckodriver 0.37.1 | Edge, `ubuntu-24.04`, `msedgedriver` |
| :--- | :--- | :--- | :--- | :--- |
| [47082876252](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47082876252) (retired probe) | `3265fe2`, before MEW-K002 | 6 of 6 checks passed | Firefox 127.0 (`@scope` unavailable): 3 button checks passed; 3 Loading Indicator checks failed on reduced region motion, reproducing LOADING-INDICATOR-03. | Not run |
| [47173499379](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379) (retired probe) | `40b85fc`, rebased on MEW-K002, same tree as merged `d19c2b0` | 6 of 6 checks passed | Firefox 127.0 (`@scope` unavailable): 6 of 6 checks passed | Not run |
| [52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608) (`browser-verification.yml`, MEW-Q001) | `ee483cc` | 12 of 12 checks passed (`@scope` and `anchor-scope` supported) | Firefox 128.0 (`@scope` and `anchor-scope` unavailable): 12 of 12 checks passed, including `280 × 280` script-blocked Menu fallback in `ltr` and `rtl` | Edge 158.0.4370.45: 12 of 12 checks passed (`@scope` and `anchor-scope` supported) |

OD-06 and OD-10 stay open for the owner's ruling. Picture comparison and the full applicable Release Gate behavior remain due on all three measured targets.

These NFC-05 cases have no measured hosted route. Each waits on Stage 3 and the owner for a route or an approved limitation before the supported-browser Release Gate (`EPIC-R`):

- The oldest desktop Safari in the window (`17.6`, released `2024-07-29`, lacking `anchor-scope`), which no hosted runner image offers (`OD-06`, `OD-10`)
- Oldest desktop Chrome and Edge in the window (`126`–`127` / `125`–`130` `OD-10` range; local `conformance:oldest` covers Chromium 125 only)
- Current desktop Chrome and current desktop Firefox (`162.0.2`) on a hosted runner (covered locally via Playwright)
- Mobile Safari, Chrome, Edge, and Firefox

Whether Firefox Extended Support Releases count toward the NFC-05 floor is pending in Stage 1. Until it rules, `browser-verification.yml` uses the first mainline release on or after the 30-month window start, Firefox 128.0 (released `2024-07-09`) for `2026-12-28`. Report a Safari WebDriver session lost mid-run as a runner result, not a failed check ([runner-images issue 14585](https://github.com/actions/runner-images/issues/14585)).
