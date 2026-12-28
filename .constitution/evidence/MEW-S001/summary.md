# MEW-S001 evidence

The FAB family cases live under conformance/cases/fab/ for Svelte, React, and web components, with the family review record reference/reviews/fab.md. The record states the dated Expressive target, the pinned inputs, the scope decisions, and the gaps that remain visible.

The lead ran the focused Playwright suite for conformance/cases/fab from conformance/ on the shared Linux box, under the shared build lock, with the local Playwright browsers Chromium 156, Firefox 157, WebKit 27.2, and the oldest-chromium project on Google Chrome 157. The final lead run after the milestone review fixes passed 108 of 108 (27 tests in each of the four projects). pnpm lint, pnpm typecheck, pnpm format:check, and pnpm build passed at source freeze.

The FAB review record's Browser coverage section still says the Playwright suite was not executed locally; the lead's later local run after the milestone review fix passed 108 of 108. FAB-GAP entries keep the missing color token sets, the FAB menu, tooltip, and motion coverage visible.

Family picture baselines are not committed under conformance/cases/fab/baselines/. The suite asserts computed styles, geometry, pixel samples, accessibility, focus, touch targets, and parity instead of picture diffs. Full pnpm conformance, pnpm verify:packages, and the picture gates are read from hosted CI on the pull request head, because this box has no devenv.
