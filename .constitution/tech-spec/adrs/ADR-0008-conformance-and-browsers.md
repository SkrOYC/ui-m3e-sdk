---
id: ADR-0008
status: accepted
date: "2026-11-29"
certainty: open
decision: OD-06
---
# ADR-0008 Conformance and browsers

## Context

Release Gates are framework-neutral checks run against every adapter and given to teams (C10), in real browsers (T4, T18). The cloud route is open (OD-06).

## Decision

- Playwright Test, at the nixpkgs driver version, drives server-rendered fixture pages for each Launch Framework, plus one mixed page, in Chromium, Firefox, and WebKit.
- The checks live in the `testing` package and run inside the page, so a team runs the same code on its own screens.
- One check compares server markup, with script blocked, against the settled activated markup for every case. It runs again on every Foundation Library upgrade.
- Parity is checked by comparing each framework's Parts and accessibility tree. One picture baseline per case and browser serves all three frameworks. Pictures are produced only inside devenv and kept in the repository.
- The Component Family review compares actual renders with the dated official Material visuals. Complete that comparison before accepting a new picture baseline as evidence of the intended appearance. Parity tests then compare the adapters against the reviewed result. The [review method](../guidelines.md#review-material-3-expressive-fidelity) covers scope, motion, and gaps.
- The oldest Chromium comes from a second nixpkgs input and is driven by the same Playwright through its executable path, as `SPK-MEW-OD003` did. Each Release picks the Chromium version at the start of NFC-05's window.
- Edge shares Chromium's engine and isn't run separately, which is a stated limitation. The oldest Firefox, real Safari, and mobile browsers belong to the cloud run.
- Checks that need no browser run in Vitest.

## Alternatives considered

- **Opus and Codex designs** converged on the runner and on a separate oldest-browser project. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted.
- A separate lockfile for the oldest browsers: unnecessary, because the spike drove the old Chromium with the current Playwright.
- The in-browser test mode: its picture assertion is experimental (U14).

## Consequences

Assumed until observed: one picture serves three frameworks (nobody measured it); pictures match between a developer machine and GitHub Actions; and OD-06's working assumption holds.
