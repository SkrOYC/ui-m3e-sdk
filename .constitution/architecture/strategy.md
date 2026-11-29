# Solution strategy

## Pattern

A framework-neutral core with thin adapters. Everything that must be identical across Launch Frameworks is written once: design values, Theme, settings, appearance, Building Blocks, component descriptions, and Release Gate checks. Each Launch Framework gets a small hand-written adapter per component.

## Why it fits

- **Parity (CAP-018, NFC-01).** What differs between frameworks is confined to BND-07, and BND-08 runs the same checks against each adapter, so a difference shows up as one adapter failing.
- **Server rendering and reduced motion (CAP-049, CAP-031, CAP-071).** Appearance is a function of markers, state, and options on Parts, so it's correct before script runs. Motion is in styles first (C9).
- **Mixed pages (CAP-067).** Theme and settings reach components through the page, not through a framework's own mechanisms.
- **One-at-a-time adoption (CAP-047).** Appearance selects only the library's own marker.
- **Fidelity (CAP-057).** BND-01 generates the values and saves them, so each change is reviewable (C7).

## Grounds

| Choice | Grounds |
| :--- | :--- |
| Shared description with hand-written adapters | `SPK-MEW-OD002`: 6 to 25 adapter lines per component per framework, in two Launch Frameworks. The third wasn't tried. |
| The library writes web component markup on the server | `SPK-MEW-OD002`: 0 differences on activation, against 13 and 29 for the alternatives. |
| One appearance layer | `SPK-MEW-OD002`: 22 of 24 rules shared. Not proven in a real browser. |
| Styles-first motion | `SPK-MEW-OD002`: styles expressed the pressed shape and a spring. Interruption mid-motion isn't proven. |
| Documentation derived from descriptions | Ruling C13. No measurement; common practice for component libraries. |
| Settings resolved once per region | Ruling C5. No measurement. |
| Symbols found from application code | Ruling C3. No measurement; routed to Stage 3 in `risks.md`. |

## Trade-offs accepted

- **Three adapters per component, by hand.** Generated adapters would give a stronger guarantee but are unproven and tend to feel foreign in each framework (C19).
- **Styles-first motion can't do everything.** Each script exception is listed, and what neither can do becomes a Deviation.
- **Full dependence on the Foundation Library** (ruling A33). No boundary exists to make it replaceable.
- **The web component adapter carries a server markup step** the other adapters don't need, and it copies composition rules from the Foundation Library.
