---
id: ADR-0003
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T12; SPK-MEW-OD003" }
---
# ADR-0003 Appearance delivery

## Context

One appearance layer serves three Launch Frameworks (BND-04) and must not be overridden by a host page's own styles, or restyle anything the library doesn't own (CAP-047).

## Decision

- Styles sit outside any cascade layer. Every selector starts with the marker the adapters write on each Part, `data-<prefix>="<component>[-<part>]"`. Option and state qualifiers sit inside `:where()`.
- Design values are custom properties with Google's names: `--md-ref-*`, `--md-sys-*`, and component names with no extra prefix. The library reads component values through fallbacks to system values and never declares them, so a Theme can override one Component Family on a region.
- `core` ships one stylesheet per component, a base stylesheet with the baseline Theme and Building Blocks, and an aggregate. The web adapter ships the display rules for its wrapper elements and hidden Parts.
- A prepared Theme is one stylesheet scoped to a region attribute. Colors use `light-dark()`. Density Levels are a region attribute that feeds sizes. Layout uses logical properties.
- Teams import stylesheets explicitly; components don't import CSS from script.

## Alternatives considered

- **Opus design:** unlayered with the library's own prefix. **Codex design:** declared layers with `--md-` names. `SPK-MEW-OD003` measured 0 of 208 declared properties lost to common host resets when unlayered, and up to 58 when layered. The owner chose `--md-` names (T12) so existing Material Themes work unchanged.

## Consequences

Assumed until observed: a team overrides through custom properties, not plain classes; a utility-class framework can't override unlayered rules; and sharing `--md-` names with Google's library on one page is a benefit, not a conflict. Google's position on the names is unconfirmed.
