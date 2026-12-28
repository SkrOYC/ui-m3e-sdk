# MEW-S005 evidence

The Progress Indicator family cases live under conformance/cases/progress-indicator/ for Svelte, React, and web components, with the family review record reference/reviews/progress-indicator.md. The record states the dated Expressive target, the pinned inputs, the scope decisions, and the gaps that remain visible.

The lead ran the focused Playwright suite for conformance/cases/progress-indicator from conformance/ on the shared Linux box, under the shared build lock, with the local Playwright browsers Chromium 156, Firefox 157, WebKit 27.2, and the oldest-chromium project on Google Chrome 157. The final lead run after the milestone review fixes passed 96 of 96 (24 tests in each of the four projects). pnpm lint, pnpm typecheck, pnpm format:check, and pnpm build passed at source freeze.

PI-GAP entries keep the pinned input mismatches, partial motion fidelity, picture baselines, the Loading Indicator handoff scope, and placement compositions visible. The milestone review fix mapped the button composition to forced-colors system colors and added it to the forced-colors gate.

Family picture baselines are not committed under conformance/cases/progress-indicator/baselines/. The suite asserts computed styles, geometry, pixel samples, accessibility, focus, touch targets, and parity instead of picture diffs. Full pnpm conformance, pnpm verify:packages, and the picture gates are read from hosted CI on the pull request head, because this box has no devenv.
