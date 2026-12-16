# B9 reference measurements

B9 measurements are reference numbers for regression investigation, not pass/fail thresholds. The product constraints defer universal download-weight, responsiveness, and motion thresholds. Use these results to compare later runs under the same workload, browser, host or runner class, viewport, and host-load conditions; do not treat a higher or lower number as a conformance failure by itself.

## Workloads

- Download weight: every entry in `.size-limit.json`, reported by size-limit minified and brotlied with the entry's configured dependency handling.
- Adapter source size: tracked `.ts`, `.tsx`, and `.svelte` files under `packages/react/src`, `packages/svelte/src`, and `packages/web/src`, excluding files matching `.test.*` or `.spec.*`.
- Discrete action: press the small square filled Button (`#button-square-filled-small`) on each `/fixtures/buttons-{framework}` pilot page and measure input to the first animation frame in which the used `border-start-start-radius` has moved at least 0.25 CSS px from rest.
- Composed interaction: on each `/cases/menu/{framework}` page, open the File actions menu with ArrowDown, move from Rename to Archive with ArrowDown, and select Archive with Enter. The harness measures input to effect for each step, the sum of the three step latencies, and the elapsed time from the open input to the selection-close effect in the scripted sequence.
- Sustained motion: observe the already-running indeterminate uncontained Loading Indicator on each `/cases/loading-indicator/{framework}` page for ten windows of at least 1,000 ms after one warm-up window, recording requestAnimationFrame cadence, long frames, estimated missed frames at 60 Hz, and animation-time advance.

## Exact run commands

Run commands from the repository root through direnv. Only one Playwright run may use the fixture server at a time because Vite binds `127.0.0.1:4173`; check that `ss -ltnp | grep 4173` is empty first. Recorded runs on the reference host are taken only when the 1-minute load average in `cat /proc/loadavg` is below 4.

Download weight:

```sh
direnv exec . pnpm size
```

Adapter source lines:

```sh
for package in react svelte web; do printf '%s ' "$package"; git ls-files "packages/$package/src/**" | grep -E '\.(ts|tsx|svelte)$' | grep -v -E '\.(test|spec)\.(ts|tsx|svelte)$' | xargs wc -l | tail -n 1; done
```

Responsiveness and motion, writing a named machine-readable run:

```sh
B9_OUTPUT=reference/readiness/b9/run-N.json B9_RUN_LABEL=run-N direnv exec . pnpm --filter @ui-m3e-sdk/conformance exec playwright test --config tests/b9/playwright.b9.config.ts
```

Run it from the repository root; `B9_OUTPUT` resolves against the repository root. Without `B9_OUTPUT`, the harness writes `reference/readiness/b9/latest-run.json`. The Playwright project is Chromium with a 1000 × 800 CSS px viewport, `en-US` locale, UTC timezone, and reduced motion set to `no-preference`. Each input or motion case discards one warm-up iteration and records ten measured iterations per adapter.

The harness stages a run at `<B9_OUTPUT>.pending-<runner PID>`. The reporter publishes that file onto `B9_OUTPUT` only when the run passes and the file was written during that run. A file whose modification time precedes the run start is stale: the reporter ignores it without publishing or deleting it. The comparison uses no added tolerance; only a modification time earlier than the run start is stale, so equal timestamps count as current. Because `afterAll` writes the staged file only after measurement collection completes, current-run files are written far enough after the run start that filesystem timestamp granularity doesn't affect the comparison. A failed or incomplete run leaves an existing output file untouched. An interrupted run can leave a `.pending-<pid>` file; if a later runner reuses that PID, the modification-time check prevents publication, and the leftover can be deleted. Playwright writes its last-run state after this reporter, so if that write fails, the run can report failure after publishing; in that case, check the published file's run label and timestamp.

## Measurement method

Input latency is `event.timeStamp` for the input event to `performance.now()` at the start of the first requestAnimationFrame callback in which the declared effect predicate is true. This includes browser input queue and dispatch delay, framework event handling and state updates applied by that point, and waiting for the frame callback; it excludes the style resolution forced by inspecting the predicate, paint, rasterization, compositing, and display presentation after that callback. The requestAnimationFrame callback argument is not used for input latency because it is the frame's vsync timestamp and can precede an input that arrived during the preceding frame interval.

The Button radius is read through a temporary probe element whose inline size is the computed logical radius. That resolves `max()` and `calc()` forms produced by the press-motion custom property to a used pixel length. The effect threshold is a visible-motion threshold, not merely the application of a pressed attribute. The Button input listener is a non-capturing listener installed after the component attachment, so the component press binding queues its spring frame before the meter queues the observing frame. During each press the meter records the two callbacks' registration order, execution order, and frame timestamp in the first frame after input, and the sample is invalid unless the component callback precedes the observer in the same frame. Each press also starts only after `data-ui-m3e-press-motion` is absent, meaning the previous press spring has settled and cleared; every measured Button sample records that settled start.

Summary percentiles use linear interpolation between closest ranks: the zero-based rank is `(p / 100) × (n - 1)`, with a fractional rank interpolated between the neighboring sorted values. Consequently, the median of an even-length series is the mean of its two middle values.

For Menu open, the effect is an expanded trigger with visible menu content whose opacity is greater than zero. For Menu move, it is Archive focused and carrying `data-highlighted`. For Menu select, it is the fixture recording the Archive action while the menu is hidden or its opacity has decreased at least 0.01 from its pre-selection opacity. The scripted sequence waits for the open opacity to reach 1 before sending the move key. Consequently, the open-to-selection elapsed measurement includes that inter-step dwell and harness synchronization, while the step-latency sum excludes it.

Frame timing uses the requestAnimationFrame timestamp argument, which is the appropriate frame cadence clock. A window ends at the first frame at least 1,000 ms after its first sampled frame. The raw frame count includes both endpoint timestamps of that closed window, so a count of 61 is not 61 FPS; the results table reports intervals per window instead. A long frame is an interval of at least 32 ms. Estimated missed frames at 60 Hz sum `max(0, round(interval / 16.666… ms) - 1)` over intervals. The harness also verifies that the Loading Indicator CSS animation's `currentTime` advances during every window. These are callback-cadence observations, not direct compositor frame-present measurements.

## Recorded results and comparison

The recorded run observations are in [`results.md`](results.md), [`run-1.json`](run-1.json), and [`run-2.json`](run-2.json). These Button values were measured after the frame-ordering repair and are not like-for-like with the superseded observer-lagged Button runs in git history. Percentile summaries use the interpolation rule documented above rather than the superseded rank rule, so percentile cells are not directly comparable with historical percentile cells even where the measurement path is unchanged. Download weight is in [`download-weight.md`](download-weight.md) and [`download-weight.json`](download-weight.json). Adapter source counts and the counting command are in [`adapter-source-lines.md`](adapter-source-lines.md).

To compare like for like, rerun the same commands at a new revision on the same host or runner class and browser version where possible, with the same viewport and iteration counts and a 1-minute load average below 4 at the start. Preserve the same output schema. Compare medians together with spread and host load; a single-sample change or a run under different load is not like for like. Investigate differences as regression evidence rather than applying a universal threshold.
