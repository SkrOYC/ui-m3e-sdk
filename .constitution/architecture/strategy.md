# Solution strategy

## Pattern

A framework-neutral core with thin adapters. Everything that must be identical across Launch Frameworks is written once. Each Launch Framework gets a small hand-written adapter per component in BND-07, which is thin by design.

## Choices

| Choice | Serves | Grounds |
| :--- | :--- | :--- |
| Shared description, hand-written adapters, shared checks | CAP-018, NFC-01 | `SPK-MEW-OD002`: 6 to 12 adapter lines per component in one Launch Framework, and 22 to 41 in the one that also needs a server markup step. The third wasn't tried. |
| The adapter writes server markup where the framework can't | CAP-049 | `SPK-MEW-OD002`: 0 differences on activation, against 13 and 29 for the alternatives. |
| One appearance layer that depends only on what's written on Parts and regions | CAP-049, CAP-067, CAP-071 | `SPK-MEW-OD002`: 22 of 24 rules shared. Not proven in a real browser. |
| Motion in styles first | CAP-031, CAP-071 | `SPK-MEW-OD002`: styles expressed the pressed shape and a spring. Interruption mid-motion isn't proven. |
| Values generated and saved | CAP-057 | Ruling C7. No measurement. |
| Documentation derived from descriptions | CAP-044, CAP-051 | Ruling C13. No measurement. |
| Settings resolved once per region | CAP-036, CAP-066 | Ruling C5. No measurement. |
| Symbols found from application code | CAP-048 | Ruling C3. No measurement; see risk 7. |

## Trade-offs accepted

- **Three adapters per component, by hand.** Generated adapters would give a stronger guarantee but are unproven (C19).
- **Styles-first motion can't do everything.** BND-05 publishes the list of cases that need script, and what neither can do becomes a Deviation.
- **Full dependence on the Foundation Library** (ruling A33). No boundary exists to make it replaceable.
- **The server markup step lives inside BND-07**, not in a boundary of its own, because only one adapter needs it. It copies composition rules from the Foundation Library.
