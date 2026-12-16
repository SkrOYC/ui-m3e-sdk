# B9 responsiveness and motion results

Recorded at revision `87c342a53bf8c13d677c0dc1bb7f6bf82b69d654` on 2026-12-16. The measured working tree contained the uncommitted B9 harness and these reference artifacts. Both Playwright invocations passed all 3 Chromium adapter measurements. Numbers are reference observations, not thresholds.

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
| Run 1 load average | start `1.75 4.20 6.24 2/1339 788333`; end `1.56 3.71 5.94 1/1359 796066` |
| Run 2 load average | start `1.48 3.62 5.89 2/1277 796962`; end `4.22 3.89 5.82 6/1568 804020` |

The 1-minute load average was below 4 when each run started. Run 2 ended at 4.22 while unrelated work was active in another checkout; the Web sustained-motion row contains one long frame. Treat that row with extra caution.

## Input-to-effect latency

Milliseconds from input-event timestamp to the first requestAnimationFrame callback observing the declared effect. Each cell is median (p25–p75; min–max) over ten measured iterations.

| Adapter | Case | Run 1 ms | Run 2 ms | Δ median ms |
| --- | --- | --: | --: | --: |
| web | Button press | 39.0 (38.8–39.1; 38.5–41.3) | 40.6 (40.2–41.7; 39.8–42.5) | +1.6 |
| web | Menu open | 37.3 (36.4–42.3; 34.8–49.1) | 46.4 (44.9–49.0; 34.2–57.3) | +9.1 |
| web | Menu move | 10.4 (9.9–13.7; 5.9–14.7) | 5.0 (4.1–11.0; 1.3–13.6) | -5.4 |
| web | Menu select | 27.2 (27.0–27.7; 26.8–28.7) | 28.5 (27.4–29.1; 12.0–29.7) | +1.3 |
| react | Button press | 39.6 (39.0–41.2; 38.3–42.7) | 41.8 (41.0–42.3; 39.1–42.4) | +2.2 |
| react | Menu open | 40.1 (38.1–49.9; 37.0–61.4) | 47.6 (43.0–50.0; 41.1–55.4) | +7.5 |
| react | Menu move | 12.9 (10.4–15.3; 1.5–16.1) | 6.0 (2.6–14.6; 1.5–16.7) | -6.9 |
| react | Menu select | 27.2 (26.9–27.8; 23.1–29.7) | 27.5 (26.6–28.1; 22.8–29.3) | +0.3 |
| svelte | Button press | 38.7 (38.3–40.5; 35.0–44.9) | 41.0 (40.1–43.7; 35.1–55.1) | +2.3 |
| svelte | Menu open | 41.9 (37.1–47.6; 35.2–52.8) | 44.5 (39.7–49.0; 34.4–58.9) | +2.6 |
| svelte | Menu move | 9.4 (5.9–12.5; 1.2–16.3) | 7.8 (2.3–13.3; 1.8–16.4) | -1.6 |
| svelte | Menu select | 26.9 (26.2–27.6; 25.7–28.2) | 27.1 (26.4–28.1; 25.4–28.4) | +0.2 |

## Composed Menu interaction

Milliseconds. Step sum is the sum of the open, move, and select input-to-effect latencies within each iteration; open-to-selection is elapsed time in the scripted sequence and includes the wait for the opening opacity to complete. Each cell is median (p25–p75; min–max) over ten measured iterations.

| Adapter | Run 1 step sum | Run 2 step sum | Δ median | Run 1 open-to-selection | Run 2 open-to-selection | Δ median |
| --- | --: | --: | --: | --: | --: | --: |
| web | 78.1 (75.7–80.8; 71.8–88.0) | 80.3 (68.5–86.9; 62.6–98.3) | +2.2 | 286.3 (286.1–290.6; 282.8–296.3) | 279.5 (271.8–281.0; 267.5–307.5) | -6.8 |
| react | 78.4 (78.1–86.0; 71.8–96.1) | 85.8 (75.1–87.6; 68.5–94.2) | +7.4 | 288.1 (287.3–295.1; 272.3–300.2) | 289.2 (282.0–297.4; 274.3–304.4) | +1.1 |
| svelte | 75.3 (72.8–86.1; 68.8–88.2) | 83.8 (74.1–89.3; 63.8–93.3) | +8.5 | 286.8 (285.1–294.9; 275.3–303.0) | 289.7 (278.7–299.7; 267.8–308.9) | +2.9 |

## Sustained Loading Indicator motion

Frame timing is aggregated across ten windows per adapter. Interval statistics are over all intervals in those windows. Frames per window uses median and min–max. Animation advance is the median CSS animation `currentTime` advance per window.

| Adapter | Run | Frames/window | Interval median ms | Interval p95 ms | Interval max ms | Long frames | Estimated missed frames | Animation advance median ms |
| --- | --- | --: | --: | --: | --: | --: | --: | --: |
| web | run-1 | 61.0 (61–62) | 16.7 | 16.7 | 16.8 | 0/605 | 0 | 1016.7 |
| web | run-2 | 61.0 (61–62) | 16.7 | 16.7 | 33.3 | 1/605 | 1 | 1033.2 |
| react | run-1 | 61.0 (61–62) | 16.7 | 16.8 | 16.8 | 0/604 | 0 | 1016.7 |
| react | run-2 | 61.0 (61–62) | 16.7 | 16.7 | 16.8 | 0/605 | 0 | 1016.7 |
| svelte | run-1 | 61.0 (61–62) | 16.7 | 16.8 | 16.8 | 0/604 | 0 | 1016.7 |
| svelte | run-2 | 62.0 (61–62) | 16.7 | 16.7 | 16.8 | 0/606 | 0 | 1033.2 |

## Comparability

The two runs are broadly comparable for the discrete and composed input workloads: menu-select medians differ by at most 1.3 ms, button-press medians by at most 2.3 ms, and most p25–p75 intervals overlap. Menu-open medians are 2.6–9.1 ms higher in run 2 and menu-move medians are 1.6–6.9 ms lower; those cases are more sensitive to where the input falls in the frame interval and, for run 2, to the load increase near the end. Sustained motion is otherwise stable: median intervals are 16.7 ms in every row, with zero long frames except one Web interval in run 2. Use the spread and environment, not a single median, when comparing a later run.

The full per-iteration samples and environment metadata are in [`run-1.json`](run-1.json) and [`run-2.json`](run-2.json). The method is in [`README.md`](README.md).
