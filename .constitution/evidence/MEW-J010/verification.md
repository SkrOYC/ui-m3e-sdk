# Verify the First Tier gap summary

The 2026-12-03 gate ran at `71a5ada87689d710c3ac7ee9ceed7a05a0eab4aa` in devenv with pnpm 12.9.0 and Playwright 1.64.1. The five `pnpm conformance --shard N/5` invocations used Chromium, Firefox, and WebKit. The sorted passing test names matched the sorted unsharded `--list` inventory exactly, for 1,251 distinct tests across 28 files.

| Shard | Tests passed | Verification |
| --- | ---: | --- |
| 1/5 | 296 | Full rerun passed. |
| 2/5 | 212 | First run passed. |
| 3/5 | 273 | First run passed. |
| 4/5 | 223 | Full rerun passed with one worker. |
| 5/5 | 247 | First run passed. |

Shard 1 initially passed 295 tests. The Chromium Svelte Text Field density-0 picture differed by four RGBA pixels. The exact picture case passed three focused repeats, then passed in the full shard rerun.

Shard 4 initially passed 222 tests. Firefox reached the configured 30-second timeout while clicking a disabled control in the prepared and bare control transition case. Three focused repeats passed in 21.0, 25.6, and 22.2 seconds. The full shard then passed with one worker, using the same inventory, assertions, and timeouts.

The synthesis contains the same 54 gap identifiers, families, and kinds as the nine records. It lists 30 missing coverage items, 23 unverified items, and one proposed Deviation. Every family has a preview disposition and a logical corner result. The Menu viewport-edge observation, reference typeface conflict, and owner scope questions each have a dedicated section. [First Tier gap summary](../../../reference/reviews/first-tier-gap-summary.md)
