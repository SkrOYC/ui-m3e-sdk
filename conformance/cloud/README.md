# Cloud browser conformance

The runner uses W3C WebDriver to drive the Vite fixture pages for Svelte, React, and Web Components. It calls the same button accessibility and touch-target checks and the same Loading Indicator server-equivalence check as Playwright. On each Loading Indicator page, it also verifies that a nested region can switch from full motion to a fade and back. The output reports browser support for CSS `@scope` alongside the region motion result. [WebDriver specification](https://www.w3.org/TR/webdriver2/)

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

The local mode defaults to Chrome and uses the fixture base URL `http://127.0.0.1:4173/`. A browser with CSS `@scope` exercises the region motion assertions without supplying the no-`@scope` Firefox observation. If the driver can disable `@scope`, the same assertions test the component with that feature unavailable.

To use a different fixture port, start Vite with `pnpm --filter @ui-m3e-sdk/conformance exec vite --port 4174 --strictPort` and set `WEBDRIVER_FIXTURE_URL=http://127.0.0.1:4174/` when you run the probe.

## Run on GitHub Actions

The browser coverage probe runs only on pushes to `feat/epic-l-actions-browser-probe`. Each job installs the locked dependencies, builds the fixture dependencies, and serves the fixtures with Vite at `http://127.0.0.1:4173/`. The job waits for its WebDriver `/status` endpoint and the `/fixtures/web` page before starting the probe. [Browser coverage probe workflow](../../.github/workflows/browser-coverage-probe.yml)

- The `safari` job enables the bundled `safaridriver` on the `macos-26` Arm64 image and opens a native desktop Safari session.
- The `firefox` job uses `ubuntu-24.04`. It verifies the SHA-256 digests of the Firefox and geckodriver 0.37.1 archives before extracting them. The session uses the extracted Firefox binary in headless mode.

For the 2026-12-03 probe, the NFC-05 window starts 30 months earlier, on 2024-06-03. Firefox 127.0 is the first mainline release in that window, released on 2024-06-11. CSS `@scope` is disabled by default in Firefox 127.0. The probe uses that shipped default for the region motion check. [NFC-05 browser compatibility constraint](../../.constitution/product/constraints.yaml)

Find the runner image, OS, browser and driver versions, and probe output in the job log, step summary, and `browser-coverage-probe-safari` or `browser-coverage-probe-firefox` artifact. The `WebDriver` line records the browser and platform negotiated by an observed session. A missing session or a failed check fails the job and is recorded as measured. Track the remaining coverage gaps through MEW-L002 and OD-06. [Browser coverage probe tickets](../../.constitution/tasks/epics/EPIC-L-actions-browser-probe.yaml) · [Browser conformance decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

## Configure the runner

Set these variables in the shell that runs the command. Keep any credentials in that shell environment.

| Variable | Value | When required |
| --- | --- | --- |
| `WEBDRIVER_URL` | WebDriver server base URL, including any path prefix such as `/wd/hub`. HTTPS is required outside loopback. | Every run |
| `WEBDRIVER_FIXTURE_URL` | Base URL of the fixture server as reachable from the browser. | Safari and Firefox runs. Optional for `local`. |
| `WEBDRIVER_FIREFOX_VERSION` | Exact Firefox version required by the NFC-05 release window. The workflow uses `127.0` for the 2026-12-03 probe. | Firefox runs |
| `WEBDRIVER_AUTHORIZATION` | Value of the HTTP `Authorization` header, if the endpoint uses one. | When required by the endpoint |
| `WEBDRIVER_LOCAL_CAPABILITIES` | JSON object of capabilities for `local` mode. The runner defaults to Chrome. | Optional |
| `WEBDRIVER_SAFARI_CAPABILITIES` | JSON object of additional capabilities for Safari. The runner requests Safari on macOS. | Optional |
| `WEBDRIVER_FIREFOX_CAPABILITIES` | JSON object of additional capabilities for Firefox. The workflow sets `moz:firefoxOptions` to select the floor binary and headless mode. | When the selected binary or other options require it |

To run both browsers against an endpoint that supports them, use `pnpm conformance:cloud`. Append `safari` or `firefox` to run one browser. The runner requires Safari on macOS and an exact Firefox version match. The Firefox region motion check requires CSS `@scope` to be unavailable.
