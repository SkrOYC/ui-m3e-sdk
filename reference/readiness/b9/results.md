# B9 responsiveness and motion results

Recorded at revision `328a70f26a1a4678f3aea9b0a1477345c7d04054` on 2026-12-16. The measured working tree contained the uncommitted frame-ordered B9 harness; these reference artifacts were regenerated from the two runs. Both Playwright invocations passed all 3 Chromium adapter measurements. Numbers are reference observations, not thresholds.

## Environment

| Field | Value |
| --- | --- |
| Host CPU | AMD Ryzen 7 PRO 4750U with Radeon Graphics |
| Logical processors | 16 |
| Memory | 29 GiB total; 14 GiB swap total |
| OS/kernel | Linux 7.3.8 x86_64 |
| Browser | Chromium 156.0.8078.4 |
| Viewport | 1000 × 800 CSS px |
| Reduced motion | no-preference |
| Iterations | 1 discarded warm-up, then 10 measured iterations per case and adapter |
| Loading Indicator window | at least 1000 ms; long frame threshold 32 ms |
| Run 1 load average | start `3.04 3.89 4.33 5/1615 1508369`; end `4.52 4.08 4.35 7/1619 1515258` |
| Run 2 load average | start `3.14 3.81 4.23 4/1572 1527145`; end `3.73 3.99 4.27 3/1647 1533881` |

The 1-minute load average was below 4 when each run started. Run 1 ended at 4.52 and run 2 ended at 3.73.

## Input-to-effect latency

Milliseconds from input-event timestamp to the first requestAnimationFrame callback observing the declared effect. Each cell is median (p25–p75; min–max) over ten measured iterations, using the interpolated percentile rule in the README.

| Adapter | Case | Run 1 ms | Run 2 ms | Δ median ms |
| --- | --- | --: | --: | --: |
| web | Button press | 22.1 (18.2–24.9; 18.0–29.7) | 25.4 (24.3–28.8; 20.6–31.4) | +3.3 |
| web | Menu open | 45.3 (42.1–46.1; 38.3–57.9) | 47.4 (45.6–50.4; 42.5–59.7) | +2.1 |
| web | Menu move | 5.2 (3.5–15.6; 2.3–16.8) | 4.3 (1.9–12.3; 1.2–14.5) | -0.8 |
| web | Menu select | 28.6 (28.1–29.4; 27.2–43.6) | 26.9 (25.4–27.9; 10.9–28.3) | -1.7 |
| react | Button press | 19.4 (18.4–29.8; 17.3–33.0) | 28.6 (24.8–30.5; 18.3–33.8) | +9.1 |
| react | Menu open | 48.3 (46.3–51.0; 43.4–56.5) | 43.8 (40.8–46.7; 34.5–58.7) | -4.5 |
| react | Menu move | 4.3 (2.9–7.0; 1.7–9.0) | 9.0 (3.2–12.0; 1.1–16.4) | +4.8 |
| react | Menu select | 28.1 (27.6–29.0; 24.3–29.5) | 27.2 (26.8–28.2; 26.1–29.0) | -0.9 |
| svelte | Button press | 29.1 (27.6–29.7; 24.5–33.8) | 28.8 (27.2–30.3; 23.4–33.1) | -0.4 |
| svelte | Menu open | 45.4 (43.2–48.6; 34.7–51.3) | 45.1 (40.3–48.5; 35.3–49.9) | -0.3 |
| svelte | Menu move | 7.5 (2.7–13.8; 1.6–15.6) | 10.5 (5.4–12.4; 2.3–15.9) | +3.0 |
| svelte | Menu select | 27.6 (26.6–28.6; 24.9–29.4) | 26.8 (26.0–27.9; 24.8–29.0) | -0.8 |

Every measured Button sample in both runs records a settled start. The first-frame callback proof names the component callback `paint` before the observer callback `readFrame` in 60 of 60 samples, with registration order, execution order, and matching frame timestamps in the machine-readable samples.

## Composed Menu interaction

Milliseconds. Step sum is the sum of the open, move, and select input-to-effect latencies within each iteration; open-to-selection is elapsed time in the scripted sequence and includes the wait for the opening opacity to complete. Each cell is median (p25–p75; min–max) over ten measured iterations.

| Adapter | Run 1 step sum | Run 2 step sum | Δ median | Run 1 open-to-selection | Run 2 open-to-selection | Δ median |
| --- | --: | --: | --: | --: | --: | --: |
| web | 83.8 (79.6–89.1; 69.7–103.0) | 80.8 (73.0–86.8; 62.9–101.3) | -2.9 | 286.9 (278.9–294.8; 271.5–307.8) | 282.4 (278.5–292.6; 267.3–309.5) | -4.6 |
| react | 82.5 (75.5–86.4; 73.7–88.2) | 79.4 (77.5–82.7; 71.6–98.0) | -3.1 | 281.6 (279.5–283.9; 276.6–289.6) | 286.8 (279.9–290.1; 275.4–308.7) | +5.2 |
| svelte | 83.3 (75.3–87.1; 62.5–91.6) | 83.3 (78.1–84.4; 63.8–88.3) | +0.0 | 285.3 (284.1–295.4; 276.3–298.6) | 292.3 (284.9–297.6; 268.6–299.8) | +7.0 |

## Sustained Loading Indicator motion

Frame timing is aggregated across ten windows per adapter. Interval statistics are over all intervals in those windows. Intervals per window uses median and min–max; raw frame counts include both endpoint timestamps of each closed window and are not FPS counts. Animation advance is the median CSS animation `currentTime` advance per window.

| Adapter | Run | Intervals/window | Interval median ms | Interval p95 ms | Interval max ms | Long frames | Estimated missed frames | Animation advance median ms |
| --- | --- | --: | --: | --: | --: | --: | --: | --: |
| web | run-1 | 60.5 (60.0–61.0) | 16.7 | 16.8 | 16.8 | 0/605 | 0 | 1025.0 |
| web | run-2 | 60.0 (60.0–61.0) | 16.7 | 16.8 | 16.8 | 0/604 | 0 | 1016.7 |
| react | run-1 | 61.0 (60.0–61.0) | 16.7 | 16.7 | 16.8 | 0/606 | 0 | 1033.3 |
| react | run-2 | 60.0 (60.0–61.0) | 16.7 | 16.7 | 16.8 | 0/604 | 0 | 1016.7 |
| svelte | run-1 | 60.5 (60.0–61.0) | 16.7 | 16.7 | 16.8 | 0/605 | 0 | 1025.0 |
| svelte | run-2 | 60.5 (60.0–61.0) | 16.7 | 16.7 | 16.8 | 0/605 | 0 | 1025.0 |

## Comparability

Run-to-run median changes (run 2 minus run 1) across adapters were -0.4 to +9.1 ms for Button press, -4.5 to +2.1 ms for Menu open, -0.8 to +4.8 ms for Menu move, -1.7 to -0.8 ms for Menu select, -3.1 to +0.0 ms for composed step sums, and -4.6 to +7.0 ms for open-to-selection elapsed time; positive values mean run 2 was slower. Loading Indicator interval medians were 16.7 ms across the rows, with 0 long frames in run 1 and 0 in run 2. These Button values are not like-for-like with the superseded observer-lagged Button runs in git history. Percentile summaries use the interpolation rule documented in the README rather than the superseded rank rule, so percentile cells are not directly comparable with historical percentile cells even where the measurement path is unchanged. Use the spread and environment, not a single median, when comparing a later run.

The full per-iteration samples and environment metadata are in [`run-1.json`](run-1.json) and [`run-2.json`](run-2.json). The method is in [`README.md`](README.md).
