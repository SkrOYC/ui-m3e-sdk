# MEW-K001 evidence summary

Verified at `0f0944a` inside devenv with Playwright 1.64.1. The Menu suite (`conformance/cases/menu`) passed in all four projects: Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2 each had 111 passed and 6 skipped, and Chromium 125.0.6422.141 had 93 passed and 24 skipped. Those skips are the stated skips for the fallback path. The repository-wide gate at `fef862b` had six failures outside the Menu family; the pull request describes them.

## Which path each engine takes

The anchored placement needs anchor positioning and `anchor-scope`. Chromium 156, Firefox 157, and WebKit 27.2 take it. Chromium 125, like Chrome and Edge 125 to 130, Firefox before 147, and Safari before 26, takes the invoker-relative rule with the generated compact fallback (OD-10).

## Initially open edge Menu at 280 × 280 CSS px, page scripts blocked

In every project the popup stays in the viewport, and every row scrolls fully into view and receives pointer events. Svelte, React, and web components match the same committed Svelte pictures in each project. On the anchored path in Chromium 156 with the pinned picture font, bounds `(x, y, width, height)` in CSS px are the same before and after activation. The trigger stays at y = 220.

| Direction | Scripts blocked | Activated |
| --- | --- | --- |
| Left to right | (122, 8, 150, 208) | (122, 8, 150, 208) |
| Right to left | (8, 8, 150, 208) | (8, 8, 150, 208) |

Before the repair, the same route placed the popup at y = 272 with height 280, and at x = −34 in right to left. Chromium 125 now renders the fallback, so its script-blocked pictures differ from its activated ones. WebKit's left-to-right pair differs by 156 pixels; each picture still matches its own committed reference.

## Anchored engines: corner matrix, scripts blocked against activated

On the anchored path, script-blocked and activated bounds agree within 1 CSS px for all three frameworks in both directions, at these placements:

- the block-end inline-end, block-end inline-start, and block-start inline-end corners, at 280 × 280 and 360 × 640;
- mid-height inline-end, at 360 × 900.

On both paths, an ordinary Menu in a `dir` subtree opposite the document, and two Menus in normal flow (the second closed or initially open), keep each popup under its own trigger.

## Known limits

- Where the popup fits on neither side of its invoker, the side before activation can differ from the Foundation Library's (OD-12).
- On the fallback path only the 280 × 280 cases are verified. At compact sizes up to 320 CSS px tall, an ordinary Menu moves at activation (OD-10).
