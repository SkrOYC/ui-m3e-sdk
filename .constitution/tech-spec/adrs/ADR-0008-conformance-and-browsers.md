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

## Alternatives considered

- **Opus and Codex designs** converged on the runner and on a separate oldest-browser project. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted.
- A separate lockfile for the oldest browsers: unnecessary, because the spike drove the old Chromium with the current Playwright.
- The in-browser test mode: its picture assertion is experimental (U14).

## Consequences

The family reviews record existing picture and Parity coverage. Native browser sessions and coverage of the full release matrix remain open under OD-06. A service inventory or runner image description supports the probe setup. Passing browser results require observed sessions.
