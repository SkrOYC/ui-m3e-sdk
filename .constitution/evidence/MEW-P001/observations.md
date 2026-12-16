# MEW-P001 cold fixture readiness

Verified at commit 55e0b89 on an AMD Ryzen 7 PRO 4750U (16 threads), Linux, devenv, Playwright 1.64.1, Vite 8.4.3. A cold run removes `conformance/node_modules/.vite` before starting; a warm run keeps it.

## Findings and classification

- MENU-10, BUTTON-05, and SWITCH-06 are classified as fixture readiness, most plausibly from dependency-optimization start-up ordering, not test synchronization. The attribution is inferential: the original failures did not reproduce locally (see Limits). The Menu picture and Switch cases already wait for `data-ready`, the navigation parity helper waits for its module script to load, and the Button pilot awaits its gate client import. The failures were missing readiness markers and lost execution contexts, which occur when client modules don't finish loading.
- The old readiness URL `/fixtures/web` is rendered through `ssrLoadModule`, so it could answer while client dependency optimization was still running. Several browser-only modules (`cases/navigation/gates-client.ts`, `fixtures/pilot-gates-client.ts`, adapter `*-client.ts` files, `tests/theme-regions-client.ts`) were outside `optimizeDeps.entries`, so a dependency first seen there could trigger reoptimization and a full reload of every connected page.

## Before the fix

The original failures did not reproduce locally. Every valid cold run of the four finding tests passed: 7 focused cold runs, a CPU-restricted run, a CPU-contended run, the four affected files cold (68 passed), the full Chromium suite cold (738 passed), and the affected files in a checkout of the review-era revision 5e29f65 with its dependency versions (56 passed). Readiness probes showed `/fixtures/web` answering after optimization only by accident of render time (1,975 ms uncontended, 9,062 ms contended).

## After the fix

- `/fixtures/harness-ready` first answered 7 ms after Vite logged `dependencies optimized`, both uncontended and under CPU contention.
- Focused four tests, Chromium: three cold runs and one warm run, 4 passed each, with no new-dependency discovery, reoptimization, `Failed to fetch`, or internal-server error in the `DEBUG=vite:deps` logs.
- Affected files (`cases/menu/release-gates.test.ts`, `cases/menu/pictures.test.ts`, `tests/pilot-gates.test.ts`, `cases/switch/switch.test.ts`), Chromium: three cold runs, 68 passed each.
- The same files in Chromium, Firefox, and WebKit: 204 passed.
- Full `pnpm conformance` (Chromium, Firefox, WebKit), cold, at 55e0b89: 2216 passed, 24 skipped, 1 failed in 28.6 min, with load average rising from 3.1 to 13.6 while other work on the host ran (a review's lint and typecheck were visible in top near the end). The failure was `[webkit] cases/dialog/release-gates.test.ts:45 react Dialog mirrors its action row and receives touch at every density`: at density 0, the Cancel and Share action centers did not receive input. That gate checks touch reach on a Dialog that animates in, far into a server that had already started, so there is no plausible causal path from the start-up change. Rerun in isolation with `--repeat-each=5` on WebKit, the whole file passed 50 of 50. It is recorded as a load-sensitive Dialog touch-gate flake and a follow-up, not as an M1 regression.
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, and `git diff --check` passed.

## Limits

This closes a demonstrated readiness gap that matches the cold-fail, warm-pass evidence in the three reviews; it is not a locally observed failing-before, passing-after pair. Browser-executed fixture modules must stay within the scan entries (`client.ts`, `*-client.ts`, or the named `fixtures/pilot-face.ts`), or the hazard returns.

## Failure reporting follow-up

The milestone review found that the first version answered `ready` even when optimization failed, because Vite 8.4.3 resolves its scan and processing promises on failure instead of rejecting them. Commit fa5b487 judges Vite's committed metadata instead: every discovered dependency must appear in `metadata.optimized`, and a logged scan failure counts as failure. Forced scan and optimizer failures in scratch configs answered 500. The real config answered 200 seven milliseconds after optimization on a cold cache, and promptly on a warm cache. The focused files passed 68 of 68 in Chromium from a cold cache.

The scoped re-review of fa5b487 probed two further failure paths in scratch configs on another port. When Vite failed synchronously while creating its optimizer cache (a read-only cache directory, EACCES), the processing promises stayed pending and `/fixtures/harness-ready` didn't answer within the probe's 4-second limit. When the initial scan-batch optimization rejected, Vite exited before it listened. Neither answers 500, and in both cases Playwright starts no tests: it times out waiting for the URL or sees the server exit. The pending case is a closeout follow-up.
