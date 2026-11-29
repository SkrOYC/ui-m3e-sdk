---
id: ADR-0007
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T13; SPK-MEW-OD004" }
---
# ADR-0007 Material Symbols as a font subset

## Context

The owner chose the variable font over per-icon images so the fill animates as the Material Reference specifies (T13). `SPK-MEW-OD004` found it feasible under conditions.

## Decision

- An application gets a subset of the variable font holding only the symbols it uses, with the fill and weight axes kept and the other two pinned.
- Markup carries the symbol's name as an attribute on an empty, hidden-from-assistive-technology element. A generated stylesheet maps each name to its code point on a pseudo-element. Ligature names are never used.
- The icon position is a fixed square. The font loads with `font-display: block`, and a generated blank fallback font ships with the subset.
- The symbols tool scans application source for literal names, adds a manual list of names known only at run time, and emits the subset, the fallback, and the stylesheet. It runs as a command and as a build plugin.

## Alternatives considered

- **Opus design:** CSS masks from per-icon SVG. **Codex design:** per-icon SVG assets with a manifest. Both give a crossfade, not a fill animation, and one weight. The spike measured the font subset at 2,844 bytes for 8 symbols, against 3,065 for SVG.

## Consequences

Assumed until observed: the scan misses some names (12 of 15 found); a development server needs another strategy because no hook knows the names at start-up; and detecting a failed font load for the development report is unreliable in one engine.
