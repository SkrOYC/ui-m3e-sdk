---
id: ADR-0010
status: accepted
date: "2026-11-29"
certainty: assumed
assumption: "Both designers converged; the owner ruled the behavior (C2, C5, C6, C12) but not these mechanisms."
---
# ADR-0010 Settings and diagnostics

## Context

Settings are resolved once per region and applied before first paint (C5, C6). Catalog diagnostics appear in development (C2, C12). Theme provides a structured contrast check for developers and for checks teams run (CAP-015).

## Decision

- A region is any element that carries the attributes in `contracts/styles-and-settings.md`. A region carries its full effective set, so styles need no ancestor selectors.
- Media queries follow Device Preferences when a setting is automatic, so they hold without script.
- The application passes a saved choice to the server render. On cached pages, the Foundation Library's inline script applies it before first paint. The library ignores a saved Theme the application no longer provides.
- A `development` condition in the package's import map selects the reporter; the default maps to no-ops with the same safe fallbacks. A page with no build step loads a development build by its own path.

## Alternatives considered

- **Opus and Codex designs** converged.
- Framework context for settings: it can't span a page that mixes frameworks. An environment variable check for reports: undefined without a bundler.

## Consequences

Assumed until observed: where the Foundation Library stores a saved choice, and whether a server can read it. `SPK-MEW-OD005` measured the condition in Vite, webpack, and Bun's bundler; other bundlers and server-rendering builds are unmeasured.

`applyRegionSettings` writes attributes for the stylesheet to read. To compose it with runtime Theme application on the same element, pass the Theme name to `applyRegionSettings` first, then call `applyTheme` with the intended contrast level. `applyTheme` defaults to standard contrast and writes inline Theme declarations. Those declarations take precedence over ordinary prepared declarations on the same element. Scheme selection still follows the region stylesheet.

A managed descendant with a matching Theme marker uses its prepared declarations, including its non-color values. That lets a component override resolve against the descendant's own contrast colors. An unmarked descendant inherits the ancestor's values through the cascade. A runtime-only Theme supplies a different contrast on a descendant when the caller applies it to that descendant directly. [Theme application guide](../../../site/src/content/docs/how-to/theming.md)

`reportThemeContrast` returns the failing pairs to its caller in development and production and preserves the supplied values. The packed fixture verified the same structured result in both modes. EPIC-M retired the separate catalog integration after verification. [Theme and packed consumer evidence](../../evidence/MEW-M001/observations.md)

[Core](../../../packages/core/src/descriptions/adapter.ts) checks declared string and boolean choices against the description before forwarding values or selecting behavior. A rejected choice uses the default. In the packed checks, each rejected choice produced one development report of `component.unknown-option-value` with only component and option names. The [Web reader](../../../packages/web/src/internal/read-choice.ts) distinguishes missing attributes from invalid values. In the packed Card check, rereading the same variant produced no additional report. When `variant` or `motion` changes, the [Web Menu](../../../packages/web/src/menu/fill.ts) reapplies both option markers and reports diagnostics only for the changed choice. It handles `open` separately. The [packed development and production checks](../../evidence/MEW-Q001/observations.md#packed-option-diagnostics) verified default Menu markup in both builds, silence in production and no duplicate report for an unchanged invalid assignment.
