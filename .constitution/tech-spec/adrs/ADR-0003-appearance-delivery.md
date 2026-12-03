---
id: ADR-0003
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T12; OD-03 closed by SPK-MEW-OD003" }
---
# ADR-0003 Appearance delivery

## Context

One appearance layer serves three Launch Frameworks (BND-04). A host page's styles mustn't override it, and it mustn't restyle anything the library doesn't own (CAP-047).

## Decision

- Styles sit outside any cascade layer. Every selector starts with the marker that adapters write on each Part and wrapper element. Option and state qualifiers sit inside `:where()`. Layout uses logical properties.
- Asymmetric component corners use the logical corner sub-tokens for the applicable shape. Verify their orientation in both inline directions.
- Design values are custom properties with Google's names. The library declares them only on regions and on its own Parts, never on the page root, so it doesn't restyle Google's components on the same page.
- The library reads component values through fallbacks to system values and never declares them, so a Theme can override one Component Family on a region.
- `core` ships one stylesheet per component, a base stylesheet, and an aggregate. The web adapter ships the display rules for its wrapper elements and hidden Parts.
- A prepared Theme is one stylesheet scoped to a region. Colors use `light-dark()`.
- Teams import stylesheets explicitly; components don't import CSS from script.

`contracts/styles-and-settings.md` holds the names.

## Alternatives considered

- **Opus design:** unlayered, with the library's own prefix. **Codex design:** declared layers with `--md-` names. `SPK-MEW-OD003` measured 0 or 1 of 208 declared properties lost to common host resets when unlayered, and up to 58 when layered. The owner chose `--md-` names (T12).

## Consequences

Assumed until observed: a team overrides through custom properties, not plain classes; a utility-class framework can't override unlayered rules; and the stylesheet layout is the designers' choice. Google's position on the names is unconfirmed.
