---
id: ADR-0010
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged; the owner ruled the behavior (C2, C5, C6, C12) but not these mechanisms, and only Vite was checked."
---
# ADR-0010 Settings and diagnostics

## Context

Settings are resolved once per region and applied before first paint (C5, C6). Reports appear in development only (C2).

## Decision

- A region is any element carrying the library's Theme, scheme, contrast, motion, and density attributes, and `dir`. Each region writes its full effective set, so styles need no ancestor selectors.
- Device Preferences are followed by media queries when a setting is automatic, so they hold without script.
- A saved choice is read from a cookie on the server, or applied by the Foundation Library's inline script before first paint on cached pages. A saved Theme the application no longer provides is ignored.
- Reports are selected by a `development` export condition; the default condition maps to no-ops with the same safe fallbacks. Plain pages load a development build explicitly.

## Alternatives considered

- **Opus and Codex designs** converged.
- Framework context for settings: it can't span a page that mixes frameworks. An environment variable check for reports: undefined without a bundler.

## Consequences

Assumed until observed: bundlers other than Vite honor the condition; `SPK-MEW-OD005` found a Vite development build needs `NODE_ENV=development`.
