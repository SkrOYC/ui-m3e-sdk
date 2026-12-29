# Cloud browser conformance

The runner uses W3C WebDriver to drive the Vite fixture pages for Svelte, React, and Web Components. It calls the same button accessibility and touch-target checks and the same Loading Indicator server-equivalence check as Playwright. On each Loading Indicator page, it also verifies that a nested region can switch from full motion to a fade and back, reporting browser support for CSS `@scope` alongside the result. For the initially open edge Menu, the runner strips scripts before serving the fixture in a same-origin `280 × 280` CSS px iframe. It requires WebDriver input to scroll the popup and reveal the last action in both directions (`ltr` and `rtl`). It then scrolls each of the six actions into view, checks visibility and hit testing at its center, and checks that the popup and trigger stayed in place. Unsupported input fails the run. [WebDriver specification](https://www.w3.org/TR/webdriver2/)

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

The First Tier browser verification workflow runs on `workflow_dispatch`, on every `pull_request`, and on `push` to `master` touching `packages/`, `conformance/`, or `.github/workflows/browser-verification.yml`. Each job installs the locked dependencies, builds the fixture dependencies, and serves the fixtures with Vite at `http://127.0.0.1:4173/`. The job waits for its WebDriver `/status` endpoint and the `ready` response from `/fixtures/harness-ready` after Vite optimizes the client and server dependencies before starting `pnpm conformance:cloud`. [Browser verification workflow](../../.github/workflows/browser-verification.yml)

The desktop matrix uses the bundled Safari and SafariDriver on `macos-26`. On `ubuntu-24.04`, [the setup script](hosted.sh) verifies SHA-256 digests before extracting each browser and driver. It runs Chrome for Testing and Edge with matching drivers and Firefox with geckodriver 0.37.1. The session must match the requested Linux browser and exact version.

| Target                       | Desktop browser                          |
| ---------------------------- | ---------------------------------------- |
| `safari`                     | Safari bundled with the runner image     |
| `firefox`, `firefox-current` | Firefox 128.0 and 162.0.2                |
| `chrome-floor`, `chrome`     | Chrome 126.0.6478.182 and 159.0.8154.112 |
| `edge-floor`, `edge`         | Edge 126.0.2592.87 and 159.0.4402.72     |

For the 2026-12-29 window, Firefox 128.0 must lack CSS `@scope`. It and both version 126 targets must lack the combined anchor positioning and `anchor-scope` support needed for anchored placement. Each desktop session runs the twelve behavior checks with wheel input for the Menu. A separate check compares the dimensions and decoded RGBA pixels of the Compose Button across all three adapters in that session. It uses the standard Button fixture with the browser’s available fonts and leaves the reviewed release baselines unchanged.

For a separate Menu-only pilot, select `ios` on manual dispatch. The workflow uses `macos-15-intel`, an iPhone 16 Simulator running iOS 18.x, and native SafariDriver. The pilot requires the no-anchor path, a trusted touch event on the Menu and actual scrolling from [SafariDriver’s mouse-to-touch translation](https://webkit.org/blog/9395/webdriver-is-coming-to-safari-in-ios-13/). A successful pilot covers only the simulated mobile Safari case. Desktop Safari and physical devices need their own evidence.

Find the runner image, OS, browser and driver versions, and check output in each job summary and `browser-verification-<target>` artifact. A lost WebDriver window or session fails the job as a runner failure. See the [browser verification report](../../reference/reviews/browser-verification.md) for the original MEW-Q001 run [52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608), measured coverage and outstanding OD-06 and OD-10 gaps. [Archived EPIC-L probe tickets](../../.constitution/tasks/completed/EPIC-L-actions-browser-probe.yaml) · [Browser conformance decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

## Configure the runner

Set these variables in the shell that runs the command. Keep any credentials in that shell environment.

| Variable | Value | When required |
| --- | --- | --- |
| `WEBDRIVER_URL` | WebDriver server base URL, including any path prefix such as `/wd/hub`. HTTPS is required outside loopback. | Every run |
| `WEBDRIVER_FIXTURE_URL` | Loopback fixture URL. The browser must also reach the runner’s loopback proxy. | All targets except `local` |
| `WEBDRIVER_FIREFOX_VERSION`, `WEBDRIVER_CHROME_VERSION`, `WEBDRIVER_EDGE_VERSION` | Exact version for the selected browser. | Firefox, Chrome or Edge respectively |
| `WEBDRIVER_AUTHORIZATION` | Value of the HTTP `Authorization` header, if the endpoint uses one. | When required by the endpoint |
| `WEBDRIVER_LOCAL_CAPABILITIES` | JSON object of capabilities for `local` mode. The runner defaults to Chrome. | Optional |
| `WEBDRIVER_SAFARI_CAPABILITIES` | JSON object of additional capabilities for Safari. The runner requests Safari on macOS. | Optional |
| `WEBDRIVER_FIREFOX_CAPABILITIES` | JSON object of additional capabilities for Firefox. The workflow sets `moz:firefoxOptions` to select the pinned binary and headless mode. | When the selected binary or other options require it |
| `WEBDRIVER_IOS_CAPABILITIES` | Additional Safari capabilities for the simulator, such as the selected device identifier. | Optional |
| `WEBDRIVER_CHROME_CAPABILITIES` | JSON object with `goog:chromeOptions` for the Chrome binary and headless mode. | Optional |
| `WEBDRIVER_EDGE_CAPABILITIES` | JSON object of additional capabilities for Microsoft Edge. The workflow sets `ms:edgeOptions` for headless execution. | Optional |

To run Safari and Firefox against an endpoint that supports both, use `pnpm conformance:cloud`. Append `safari`, `firefox`, `chrome`, `edge`, `ios`, or `local` to run one target.
