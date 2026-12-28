# Draft: Chromium renderer crash when a popover-promoted fixed element with an active position-try fallback receives inline `position-try-fallbacks: flip-y`

Status: draft only, not filed. Prepared 2026-12-28 UTC for SDK OD-11 and pending the owner's ruling.

## Summary

A fixed, anchored element with an active custom `position-try` fallback crashes the Chromium renderer when it is promoted to a popover and then receives inline `position-try-fallbacks: flip-y` in the same activation. The page in [index.html](index.html) reproduces the crash deterministically in Chrome for Testing 156.0.8078.4, Google Chrome 157.0.8103.78, and Google Chrome 158.0.8127.88.

## Environment

- Chrome for Testing 156.0.8078.4, Linux x86_64, headless Playwright Chromium (both the full Chrome binary and the `chrome-headless-shell` binary).
- Google Chrome 157.0.8103.78, Linux x86_64, headless Playwright Chromium.
- Google Chrome 158.0.8127.88, Linux x86_64, headless Playwright Chromium.
- Viewport: 280 × 280 CSS px, device scale factor 1, `prefers-reduced-motion: reduce`.
- Detection: Playwright `page.on("crash")` and `page.waitForFunction` failing with `Target crashed`; the browser process itself remains alive.

## Steps to reproduce

1. Open [index.html](index.html) in an affected build, or run `node reference/reviews/od-11-chromium-repro/probe.mjs --browser=<path> --iterations=20` from the repository root.
2. The page renders a fixed 150 × 208 CSS px popup anchored to a trigger near the bottom-left edge. The popup's custom `position-try: --shift-end, --flip-above` list rejects the first candidate because it still overflows below, then applies `--flip-above` as the second candidate at y = 4.
3. After one painted frame (two `requestAnimationFrame` callbacks), the page sets `popover="manual"`, calls `showPopover()`, and writes inline styles matching the Foundation Library's anchored placement, including `position-try-fallbacks: flip-y`.

## Expected behavior

The popup renders in the top layer at its anchored position and the renderer stays alive.

## Actual behavior

The renderer crashes during or immediately after the activation update. Every run (20 of 20 on each of the three builds, and 10 of 10 in the 156 headless shell) fails with `page.waitForFunction: Target crashed`. No Chromium crash dump was inspected.

The same page with `?reset=1`, which adds `position-try: none !important` on `#popup[popover]`, passes 20 of 20 in all three builds. The reset overrides the inline `position-try-fallbacks: flip-y` and suppresses the crash.

## Reduced test case observations

- The crash requires an active custom try fallback that follows at least one rejected candidate. `?single=1` leaves only `--flip-above` active at index 0 and passes 10 of 10 on 156 and 157. A try list with two entries where the first candidate wins also passes.
- Removing the fallback (`?none=1`) passes 10 of 10 on 156.
- A painted frame before activation is required. Same-task activation or a single `requestAnimationFrame` before first paint (`?sync=1`) passes 10 of 10 on 156 and 157. Two `requestAnimationFrame` callbacks or `setTimeout(..., 50)` crashes.
- In the same minimal page, the crash persisted without `align-self`, without `will-change` or transitions, and without `max-block-size: stretch` or `min-block-size` in the try rules.
- The crash reproduces in 156, 157, and 158, so no available build tested contains a fix.

## Attachments

Attach [index.html](index.html) as the self-contained HTML test case. The `probe.mjs` runner and the recorded counts are in [README.md](README.md) and [results.json](results.json).
