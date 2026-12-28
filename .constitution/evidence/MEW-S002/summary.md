# MEW-S002 evidence

The Button Group family cases live under conformance/cases/button-group/ for Svelte, React, and web components, with the family review record reference/reviews/button-group.md. The record states the dated Expressive target, the pinned inputs, the scope decisions, and the gaps that remain visible.

The lead ran the focused Playwright suite for conformance/cases/button-group from conformance/ on the shared Linux box, under the shared build lock, with the local Playwright browsers Chromium 156, Firefox 157, WebKit 27.2, and the oldest-chromium project on Google Chrome 157. The final lead run after the milestone review fixes passed 144 of 144 (36 tests in each of the four projects). After pull-request review found that Button Group icon glyphs kept the SVG initial black fill, the family stylesheet binds the button-leading-icon and icon-button-icon SVG children to fill: currentColor, and the suite asserts that each glyph fill equals the button content color in light and dark schemes and the forced-colors system colors. The lead reran the focused suite after that fix, and it passed 156 of 156 (39 tests in each of the four projects). pnpm lint, pnpm typecheck, pnpm format:check, and pnpm build passed at source freeze.

BG-GAP entries keep the missing pinned token sets, borrowed focus geometry, overflow customization, motion, picture baselines, and density coverage visible.

Family picture baselines are not committed under conformance/cases/button-group/baselines/. The suite asserts computed styles, geometry, pixel samples, accessibility, focus, touch targets, and parity instead of picture diffs. Full pnpm conformance, pnpm verify:packages, and the picture gates are read from hosted CI on the pull request head, because this box has no devenv.
