---
id: ADR-0007
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T13; OD-04 closed by SPK-MEW-OD004" }
---
# ADR-0007 Material Symbols as a font subset

## Context

The owner chose the variable font over per-icon images so the fill animates as the Material Reference specifies (T13). `SPK-MEW-OD004` found it feasible under conditions.

## Decision

- An application gets a subset of the variable font that holds only the symbols it uses. The subset keeps the fill and weight axes and pins the other two. Subsetting follows the font's own glyph substitutions; without them, filled designs broke in 10 to 13 of 18 axis combinations.
- Markup carries the symbol's name as an attribute on an empty element hidden from assistive technology. A generated stylesheet maps each name to its code point on a pseudo-element, with empty alternative text. Ligature names are never used.
- The icon position is a fixed square. The font loads with `font-display: block`. A generated blank fallback font ships with the subset, and a style rule loads it up front.
- The symbols tool scans application source for literal names, adds a manual list, and emits the subset, the fallback, and the stylesheet. It runs as a command and as a build plugin.
- The development report for a failed load (CAP-072) uses the browser's font-loading interface where it's reliable. In WebKit it isn't, which is a stated limitation.

## Alternatives considered

- **Opus design:** CSS masks from per-icon SVG. **Codex design:** per-icon SVG assets with a manifest. Both give a crossfade, not a fill animation, and one weight. For 8 symbols the spike measured 2,844 bytes for the subset, plus 1,724 for the fallback font and 425 for the rules, against 3,065 compressed for 16 SVG files.

## Consequences

Assumed until observed: the scan misses some names (12 of 15 found), and a development server needs another strategy because the names aren't available at start-up.
