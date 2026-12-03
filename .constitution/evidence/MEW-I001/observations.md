# Motion contact sheet probe

The probe ran in devenv with Playwright 1.64.1 and its pinned Chromium. Both sheets were visually inspected. A pixel check counted distinct thumbnails, confirmed the contact sheet dimensions, and compared the source and thumbnail aspect ratios.

| Input | Sampling | Observed result |
| :--- | :--- | :--- |
| Official Loading Indicator page, video 1 | 4 fps from 0 s through the last sample at 4.50 s | 19 distinct thumbnails in a 1340 × 686 PNG. All presented times matched the requested times. Both indicators morphed through starbursts, rounded polygons, and ovals. The 2048 × 600 video scaled to 320 × 93.75. |
| Direct URL for the same clip | 4 fps from 0 s through 0.50 s | All three thumbnails matched the page-discovered samples pixel for pixel. |
| Local recording of the SDK web fixture | 12 fps from 1 s through 2.50 s | 19 distinct thumbnails in a 1340 × 1116 PNG. The shapes showed intermediate contours, pentagons, and ovals. At 2.50 s, Chromium presented the frame at 2.48 s. Thumbnails kept the 320 × 180 source dimensions. |

The local recording also produced 13 samples at 120 fps over a 0.10-second range. Chromium presented three distinct source frames in that interval, and the sheet reused each frame at the requested times it covered.

## Reproduce the probe

Set `CACHE_DIR` to a task-owned cache and use it for `TMPDIR`. Run the commands from the repository root in devenv. To create `sdk.webm`, serve the existing conformance fixture with `pnpm --filter @ui-m3e-sdk/conformance exec vite --host 127.0.0.1 --port 4183 --strictPort` after building the conformance dependencies. Record the page at `/cases/loading-indicator/web` through a Playwright browser context with a 320 × 180 recording size. Allow the page to animate for at least three seconds before closing the context. The sampled range skips the blank startup interval.

```sh
PAGE=https://m3.material.io/components/loading-indicator/overview
MEDIA_URL='https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm0fcl84h-Loading-Indicator-Overview-A-Sync.mp4?alt=media'

pnpm --silent review:motion --page "$PAGE" --list
pnpm --silent review:motion --page "$PAGE" --video 1 --output "$CACHE_DIR/official.png"
pnpm --silent review:motion --url "$MEDIA_URL" --end 0.5 --output "$CACHE_DIR/direct.png"
pnpm --silent review:motion --file "$CACHE_DIR/sdk.webm" --fps 12 --start 1 --end 2.5 --output "$CACHE_DIR/sdk.png"
```

Inspect each PNG and compare its labels with the requested and presented times in the JSON output. Stop the fixture server and remove the task cache after the review.
