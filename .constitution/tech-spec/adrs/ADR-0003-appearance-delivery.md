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

- Styles sit outside any cascade layer. Every selector starts with the marker that adapters write on each Part and wrapper element, except the region rules below. Option and state qualifiers sit inside `:where()`. Layout uses logical properties.
- In a component stylesheet, a rule may start with a region setting attribute (`data-ui-m3e-theme`, `-scheme`, `-contrast`, `-motion`, or `-density`) only to set an inherited component flag: a library custom property that a marker-first rule of the same component reads. Every other component rule starts with the marker. The Loading Indicator uses this form: each motion region sets `--ui-m3e-loading-indicator-reduced-motion` (empty for reduced, `initial` for full), and the shape Part's still values read it, so the nearest motion region decides at any depth without `@scope`. The base stylesheet's region rules, which set `color-scheme` and the motion and density wiring, also start with their region attribute. Recorded as built in the merged EPIC-K code (pull request #15) and assumed until the owner confirms it. The assumption is that the wave lead accepted it while the owner was away, under the owner's delegation given in chat on 2026-12-03. This addition is assumed and isn't covered by the settled evidence of this ADR.
- `pnpm lint` enforces part of this through `tools/lint/check-css.ts`: each selector in an authored stylesheet under `packages/` must start with `data-ui-m3e` or one of its `-contrast`, `-density`, `-motion`, `-scheme`, `-symbol`, or `-theme` forms, any other `data-*` qualifier must sit inside `:where()`, and `@layer` is rejected. The check doesn't inspect what a region-first rule declares, so review enforces the flag-only limit.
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

The inherited motion flag passed the region motion check in Firefox 127.0 with CSS `@scope` unavailable, in all three Launch Frameworks, in [run 47173499379](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/47173499379). Still assumed: consumer CSS minifiers keep the empty flag value `--ui-m3e-loading-indicator-reduced-motion: ;`.
