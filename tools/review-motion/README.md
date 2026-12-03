# Review motion

Run the helper from the repository root in devenv. Use a task-owned cache for recordings and sheets. Set `TMPDIR` to that directory for browser scratch, and remove its intermediate files after the review.

To list the videos from the rendered Loading Indicator page, run the following command:

```sh
pnpm review:motion --page https://m3.material.io/components/loading-indicator/overview --list
```

Use `--video` to select a clip by its one-based index. The default is the first clip. In the following examples, `CACHE_DIR` is your task-owned cache, and `MEDIA_URL` is a direct HTTP(S) video URL.

```sh
pnpm review:motion --page https://m3.material.io/components/loading-indicator/overview --video 1 --output "$CACHE_DIR/official.png"
pnpm review:motion --url "$MEDIA_URL" --output "$CACHE_DIR/reference.png"
pnpm review:motion --file "$CACHE_DIR/sdk.webm" --fps 12 --start 0.5 --end 2 --output "$CACHE_DIR/sdk.png"
```

The default rate is 4 frames per second. Samples start at `--start` and continue on the sampling grid through `--end`, excluding the clip's end boundary. By default the range covers the whole clip. Choose a shorter range for long clips or high sampling rates. Each sheet holds up to 240 samples.

The sheet labels each sample with its requested time and the timestamp of the browser-presented frame. The JSON output records the source, range, sampling rate, dimensions, and both times for every sample. Use `pnpm --silent review:motion` to capture the JSON without the script banner. Open the PNG to inspect the shapes between states. Downloads stay in memory.
