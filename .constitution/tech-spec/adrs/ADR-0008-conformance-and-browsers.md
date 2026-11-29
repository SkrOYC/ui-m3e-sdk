---
id: ADR-0008
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "C10, T4, T7, T18; SPK-MEW-OD003" }
---
# ADR-0008 Conformance and browsers

## Context

Release Gates are framework-neutral checks run against every adapter and given to teams (C10), in real browsers, including the oldest supported.

## Decision

- Playwright Test, at the nixpkgs driver version, drives server-rendered fixture pages for each Launch Framework, plus one mixed page, in Chromium, Firefox, and WebKit.
- The checks themselves live in the `testing` package and run inside the page, so a team runs the same code on its own screens.
- One check compares server markup, with script blocked, against activated markup for every case. It runs again on every Foundation Library upgrade.
- Parity is checked by comparing each framework's Parts and accessibility tree. One picture baseline per case and browser serves all three frameworks.
- Pictures are produced only inside devenv and kept in the repository.
- A second project with its own lockfile runs the oldest supported Chromium on every change. The oldest Firefox and real Safari run on a cloud browser service before each Release.
- Checks that need no browser run in Vitest.

## Alternatives considered

- **Opus and Codex designs** converged on the runner and the two-project split. Codex proposed pictures per platform from the hosted service; Opus one set from devenv, which is adopted because hosted jobs run inside devenv too.
- In-browser test mode: its picture comparison is still experimental.

## Consequences

Assumed until observed: pictures match between a developer machine and the hosted service; the cloud service offers the old versions needed; and picture storage stays manageable.
