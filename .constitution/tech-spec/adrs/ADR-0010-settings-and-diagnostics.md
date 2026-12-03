---
id: ADR-0010
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged; the owner ruled the behavior (C2, C5, C6, C12) but not these mechanisms."
---
# ADR-0010 Settings and diagnostics

## Context

Settings are resolved once per region and applied before first paint (C5, C6). Reports appear in development only (C2).

## Decision

- A region is any element that carries the attributes in `contracts/styles-and-settings.md`. A region carries its full effective set, so styles need no ancestor selectors.
- Media queries follow Device Preferences when a setting is automatic, so they hold without script.
- The application passes a saved choice to the server render. On cached pages, the Foundation Library's inline script applies it before first paint. The library ignores a saved Theme the application no longer provides.
- A `development` condition in the package's import map selects the reporter; the default maps to no-ops with the same safe fallbacks. A page with no build step loads a development build by its own path.
- Verify the public Theme and region-settings composition with prepared CSS and runtime application. Cover descendants that adjust contrast inside a named Theme. Document which operation owns the resolved declarations and verify the supported order for callers that use both operations.
- Evaluate contrast diagnostics against the existing structured contrast report and verify any catalog change with a public failing Theme. Evaluate package `sideEffects` metadata with packed consumers, including development registration and production output, before applying metadata.

## Alternatives considered

- **Opus and Codex designs** converged.
- Framework context for settings: it can't span a page that mixes frameworks. An environment variable check for reports: undefined without a bundler.

## Consequences

Assumed until observed: where the Foundation Library stores a saved choice, and whether a server can read it. `SPK-MEW-OD005` measured the condition in Vite, webpack, and Bun's bundler; other bundlers and server-rendering builds are unmeasured.
