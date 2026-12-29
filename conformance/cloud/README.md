# Cloud browser conformance

The runner uses W3C WebDriver to drive the Vite fixture pages for Svelte, React, and Web Components. It calls the same button accessibility and touch-target checks and the same Loading Indicator server-equivalence check as Playwright. On each Loading Indicator page, it also verifies that a nested region can switch from full motion to a fade and back, reporting browser support for CSS `@scope` alongside the result. On each Menu page, it serves the fixture through a local loopback script-blocking proxy inside a same-origin `280 × 280` CSS px iframe viewport (`/__viewport__`) to verify that an initially open edge Menu with page scripts blocked keeps all 6 actions reachable in both `ltr` and `rtl` directions, reporting support for CSS `anchor-scope` alongside the result. [WebDriver specification](https://www.w3.org/TR/webdriver2/)

## Verify the runner locally

Build the fixture dependencies and start Vite in devenv.

```sh
pnpm --filter @ui-m3e-sdk/conformance... build
pnpm --filter @ui-m3e-sdk/conformance exec vite
```

In a second devenv shell, point the runner at an available local WebDriver endpoint. This example assumes a Chrome endpoint listening on port `9515`. If the endpoint requires additional capabilities, export `WEBDRIVER_LOCAL_CAPABILITIES` with the JSON object for that driver.

```sh
WEBDRIVER_URL=http://127.0.0.1:9515 pnpm conformance:cloud local
```

The local mode defaults to Chrome and uses the fixture base URL `http://127.0.0.1:4173/`. A browser with CSS `@scope` and `anchor-scope` exercises the Loading Indicator region motion and script-blocked Menu assertions without supplying the no-`@scope` or no-`anchor-scope` floor observations.

To use a different fixture port, start Vite with `pnpm --filter @ui-m3e-sdk/conformance exec vite --port 4174 --strictPort` and set `WEBDRIVER_FIXTURE_URL=http://127.0.0.1:4174/` when you run the checks.

## Run on GitHub Actions

The First Tier browser verification workflow runs on `workflow_dispatch`, on every `pull_request`, and on `push` to `master` touching `packages/`, `conformance/`, or `.github/workflows/browser-verification.yml`. Each job installs the locked dependencies, builds the fixture dependencies, and serves the fixtures with Vite at `http://127.0.0.1:4173/`. The job waits for its WebDriver `/status` endpoint and the `/fixtures/web` page before starting `pnpm conformance:cloud`. [Browser verification workflow](../../.github/workflows/browser-verification.yml)

- The `safari` job enables the bundled `safaridriver` on the `macos-26` Arm64 image and opens a native desktop Safari session.
- The `firefox` job uses `ubuntu-24.04`. It verifies the SHA-256 digests of the Firefox floor archive and `geckodriver` 0.37.1 before extracting them, then runs the extracted Firefox binary in headless mode.
- The `edge` job uses `ubuntu-24.04` with the preinstalled Microsoft Edge and `msedgedriver` binaries in headless mode.

For the `2026-12-28` verification run (`52419641608`), the NFC-05 window starts 30 months earlier, on `2024-06-28`. Firefox `128.0` is the first mainline release in that window, released on `2024-07-09`. Both CSS `@scope` and `anchor-scope` are unavailable in Firefox `128.0`, so the floor run verifies nearest-region reduced motion and the script-blocked `280 × 280` Menu compact fallback natively across all three Launch Frameworks. [NFC-05 browser compatibility constraint](../../.constitution/product/constraints.yaml) · [Browser verification report](../../reference/reviews/browser-verification.md)

Find the runner image, OS, browser and driver versions, and check output in the job log, step summary, and `browser-verification-safari`, `browser-verification-firefox`, or `browser-verification-edge` artifact. The `WebDriver` line records the browser and platform negotiated by an observed session. A missing session or a failed check fails the job and is recorded as measured. Track the remaining `NFC-05` coverage gaps through `OD-06` and `OD-10`. [Archived EPIC-L probe tickets](../../.constitution/tasks/completed/EPIC-L-actions-browser-probe.yaml) · [Browser conformance decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

## Configure the runner

Set these variables in the shell that runs the command. Keep any credentials in that shell environment.

| Variable | Value | When required |
| --- | --- | --- |
| `WEBDRIVER_URL` | WebDriver server base URL, including any path prefix such as `/wd/hub`. HTTPS is required outside loopback. | Every run |
| `WEBDRIVER_FIXTURE_URL` | Base URL of the fixture server as reachable from the browser. | Safari, Firefox, and Edge runs. Optional for `local`. |
| `WEBDRIVER_FIREFOX_VERSION` | Exact Firefox version required by the NFC-05 release window. The workflow uses `128.0` for the `2026-12-28` verification window. | Firefox runs |
| `WEBDRIVER_AUTHORIZATION` | Value of the HTTP `Authorization` header, if the endpoint uses one. | When required by the endpoint |
| `WEBDRIVER_LOCAL_CAPABILITIES` | JSON object of capabilities for `local` mode. The runner defaults to Chrome. | Optional |
| `WEBDRIVER_SAFARI_CAPABILITIES` | JSON object of additional capabilities for Safari. The runner requests Safari on macOS. | Optional |
| `WEBDRIVER_FIREFOX_CAPABILITIES` | JSON object of additional capabilities for Firefox. The workflow sets `moz:firefoxOptions` to select the floor binary and headless mode. | When the selected binary or other options require it |
| `WEBDRIVER_EDGE_CAPABILITIES` | JSON object of additional capabilities for Microsoft Edge. The workflow sets `ms:edgeOptions` for headless execution. | Optional |

To run Safari and Firefox against an endpoint that supports both, use `pnpm conformance:cloud`. Append `safari`, `firefox`, `edge`, or `local` to run one target. The runner requires Safari on macOS and an exact Firefox version match, and the Firefox floor run requires both CSS `@scope` and CSS `anchor-scope` to be unavailable.
