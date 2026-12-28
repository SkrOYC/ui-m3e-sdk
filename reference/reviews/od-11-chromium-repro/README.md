# OD-11 Chromium renderer-crash reproduction

This directory isolates the Chromium renderer crash recorded under OD-11 in the [Menu review](../menu.md). It does not rule on OD-11, and no upstream bug has been filed. The interim `position-try: none !important` reset in `packages/core/css/components/menu.css` stays unchanged until the owner rules.

## What the page does

[index.html](index.html) is a standalone page with inline CSS and JavaScript. It places a trigger at the bottom-left of a 280 × 280 CSS px viewport and a fixed 150 × 208 CSS px popup anchored to it.

Before activation, the popup is not a popover and applies a custom `position-try` list with two candidates: `--shift-end` and `--flip-above`. The base position below the trigger overflows the viewport, `--shift-end` still overflows below and is rejected, and `--flip-above` wins as the second candidate, placing the popup above the trigger at y = 4. After one painted frame (two `requestAnimationFrame` callbacks), the script matches the Foundation Library's activation path: it sets `popover="manual"`, calls `showPopover()`, resets the inline inset and margin, writes the anchored inline styles, and sets `position-try-fallbacks: flip-y`.

Query flags select the control variants:

| Query | Behavior |
| --- | --- |
| none | Deterministic reproduction: active second-candidate try fallback, painted frame, popover promotion, inline `position-try-fallbacks: flip-y`. |
| `?reset=1` | Adds the `menu.css` interim reset `position-try: none !important` on `#popup[popover]`. |
| `?single=1` | Applies only `position-try: --flip-above`, so the active fallback is the first candidate. |
| `?none=1` | Applies `position-try: none` before activation. |
| `?sync=1` | Activates synchronously before the flipped state is painted. |

## How to run

Open `index.html` in an affected Chromium build at a viewport around 280 × 280 CSS px. The renderer tab crashes after the first painted frame. In a fixed build or with `?reset=1`, the popup stays rendered.

The automated probe runs one fresh page context per iteration in headless Playwright Chromium and reports crashes, passes, errors, and the browser version:

```bash
node reference/reviews/od-11-chromium-repro/probe.mjs \
  --browser=/opt/google/chrome-157/chrome --iterations=20

node reference/reviews/od-11-chromium-repro/probe.mjs \
  --browser=/opt/google/chrome-157/chrome --iterations=20 --reset

node reference/reviews/od-11-chromium-repro/probe.mjs \
  --browser=/opt/google/chrome-157/chrome --iterations=10 --single
```

`probe.mjs` uses the repository's `@playwright/test` dependency and launches the executable passed with `--browser` (or `CHROME_PATH`) with `--headless`. A crash is counted from Playwright's `page.on("crash")` event or a `Target crashed` error from `page.waitForFunction`. All failing runs reported `page.waitForFunction: Target crashed` and `0` errors. `--none`, `--single`, `--sync`, and `--query=<text>` are also supported.

## Browser versions and counts

Versions were read from each binary's `--version` output on 2026-12-28 UTC:

- Chrome for Testing 156.0.8078.4, Playwright bundled Chromium revision 1248 at `/workspace/ui-m3e-sdk/.grok-bot/pig-scratch/EPIC-V/pw-browsers/chromium-1248/chrome-linux64/chrome` (and its sibling `chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`).
- Google Chrome 157.0.8103.78 at `/opt/google/chrome-157/chrome`.
- Google Chrome 158.0.8127.88 at `/opt/google/chrome-next/chrome`.

No Chromium 156 build was previously expected on this box, but Playwright's bundled Chromium revision 1248 reports `Google Chrome for Testing 156.0.8078.4`.

| Build | Viewport and motion | Without reset | With `position-try: none !important` |
| --- | --- | --- | --- |
| Chrome for Testing 156.0.8078.4 (full Chrome) | 280 × 280, reduced motion | 20 / 20 crashed | 0 / 20 crashed (20 passed) |
| Chrome for Testing 156.0.8078.4 (headless shell) | 280 × 280, reduced motion | 10 / 10 crashed | 0 / 10 crashed (10 passed) |
| Google Chrome 157.0.8103.78 | 280 × 280, reduced motion | 20 / 20 crashed | 0 / 20 crashed (20 passed) |
| Google Chrome 158.0.8127.88 | 280 × 280, reduced motion | 20 / 20 crashed | 0 / 20 crashed (20 passed) |

The crash still reproduces in 157 and 158, so none of the available builds contains a fix. The page has no transitions and applies the anchored inline styles directly, matching the Foundation Library's reduced-motion path where `anchorable()` is true because every transition duration is zero.

### Isolating conditions

Probe runs on the same page, 10 iterations each:

| Build | Variant | Crashes | Passes | Result |
| --- | --- | --- | --- | --- |
| 156.0.8078.4 | `?single=1` (active fallback is the first candidate) | 0 | 10 | Pass |
| 156.0.8078.4 | `?none=1` (no fallback applied before activation) | 0 | 10 | Pass |
| 156.0.8078.4 | `?sync=1` (activate before the flipped state is painted) | 0 | 10 | Pass |
| 156.0.8078.4 | default (active second candidate, painted frame) | 20 | 0 | Crash |
| 157.0.8103.78 | `?single=1` | 0 | 10 | Pass |
| 157.0.8103.78 | `?sync=1` | 0 | 10 | Pass |

Additional scratch probes on the same 156 build showed the crash persisted after removing `align-self`, `will-change`, and the transitions, and after removing `max-block-size: stretch` and `min-block-size` from the try rules. Activation in the same task, after a single `requestAnimationFrame` before first paint, or in a `setTimeout(..., 0)` callback did not crash; activation after a painted frame (`setTimeout(..., 50)` or two `requestAnimationFrame` callbacks) did. A try list where the active fallback was the first candidate did not crash even with a second listed candidate. The observed conditions are therefore an active custom try fallback that follows at least one rejected candidate, a painted frame in that state, promotion to a popover, and an inline `position-try-fallbacks: flip-y` update.

## Reduced-motion trade-off

The interim reset in `menu.css` disables the CSS flip fallback for activated popovers. Under reduced motion, an activated Menu that needs to flip leaves the Foundation Library's anchoring mode for its scripted placement, which may lag a frame while scrolling. The reset stays in place until the owner rules on OD-11; EPIC-R (N6) is the follow-up path once that ruling lands.

## Files

- [index.html](index.html) — self-contained reproduction with the query controls.
- [probe.mjs](probe.mjs) — headless Playwright runner that reports counts.
- [results.json](results.json) — machine-readable run results.
- [upstream-bug-report.md](upstream-bug-report.md) — draft upstream report, not filed.
