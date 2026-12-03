# MEW-K001 evidence summary

Verified at `fef862b` inside devenv with Playwright 1.64.1. Every Menu case passed in Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2, and Chromium 125.0.6422.141. The repository-wide run had six failures, all outside the Menu family; the pull request describes them.

## Initially open edge Menu at 280 × 280 CSS px, page scripts blocked

The popup stays in the viewport and every row scrolls fully into view and receives pointer events. Svelte, React, and web components produce the same values and match the same committed Svelte pictures in each project. Bounds are `(x, y, width, height)` in CSS px in Chromium 156 with the pinned picture font. The trigger stays at y = 220.

| Direction | Scripts blocked | Activated |
| --- | --- | --- |
| Left to right | (122, 8, 150, 208) | (122, 8, 150, 208) |
| Right to left | (8, 8, 150, 208) | (8, 8, 150, 208) |

Before the repair, the same route placed the popup at y = 272 with height 280, and at x = −34 in right to left.

## Corner matrix, scripts blocked against activated

Scripts-blocked and activated bounds agree within 1 CSS px in all four projects, in both directions and for all three frameworks, at each of these placements:

- block-end inline-end and block-end inline-start corners, at 280 × 280 and 360 × 640;
- the block-start inline-end corner, at 280 × 280 and 360 × 640;
- mid-height inline-end, at 360 × 900;
- an ordinary Menu in a `dir` subtree opposite the document's direction, at 1000 × 800.

## Known limit

Where the popup fits on neither side of its invoker, the side before activation can differ from the Foundation Library's. MENU-06 in `reference/reviews/menu.md` and OD-12 record the measured cases.
