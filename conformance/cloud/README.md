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

In GitHub Actions, select [First Tier browser verification](../../.github/workflows/browser-verification.yml), choose **Run workflow**, select the revision and pick one browser group. Native browser verification runs only on manual dispatch.

The separate [CI workflow](../../.github/workflows/ci.yml) runs one `wave-1` job on pull requests that match its path filters. Dispatch CI manually to include both full Playwright suites, `pnpm conformance` and `pnpm conformance:oldest`. Merging does not trigger CI. [Pages](../../.github/workflows/pages.yml) still deploys the site on relevant pushes to `master`.

Each desktop job installs the locked dependencies, builds the fixture dependencies, and serves the fixtures with Vite at `http://127.0.0.1:4173/`. The job waits for its WebDriver `/status` endpoint and the `ready` response from `/fixtures/harness-ready` after Vite optimizes the client and server dependencies before starting `pnpm conformance:cloud`.

The desktop matrix uses the bundled Safari and SafariDriver on `macos-26`. On `ubuntu-24.04`, [the setup script](hosted.sh) verifies SHA-256 digests before extracting each browser and driver. It runs Chrome for Testing and Edge with matching drivers and Firefox with geckodriver 0.37.1. The session must match the requested Linux browser and exact version.

| Target                       | Desktop browser                          |
| ---------------------------- | ---------------------------------------- |
| `safari`                     | Safari bundled with the runner image     |
| `firefox`, `firefox-current` | Firefox 128.0 and 162.0.2                |
| `chrome-floor`, `chrome`     | Chrome 126.0.6478.182 and 159.0.8154.112 |
| `edge-floor`, `edge`         | Edge 126.0.2592.87 and 159.0.4402.72     |

The default `group=standard` runs these seven targets. Select `group=fallback` for a separate manual sweep of 26 Linux archives. It covers Firefox 129.0 through 146.0 and one Chrome for Testing and Edge build per major from 127 through 130. Read the CSS support result for each session to identify its Menu placement path. The [pins](hosted.sh) pair Edge 127.0.2651.105 with driver 127.0.2651.107 and Edge 128.0.2739.79 with driver 128.0.2739.81 under [Microsoft’s three-part matching rule](https://learn.microsoft.com/en-us/microsoft-edge/webdriver/#download-microsoft-edge-webdriver).

For the 2026-12-29 window, Firefox 128.0 must lack CSS `@scope`. It and both version 126 targets must lack the combined anchor positioning and `anchor-scope` support needed for anchored placement. Each desktop session records 48 checks. The twelve checks above run first. The [family cases](pictures.ts) then verify at least one state change in each adapter per family and compare nine sets of pictures. They use the browser’s available fonts and the Navigation fixture’s shared symbol stylesheet. These samples leave the reviewed release baselines unchanged.

| Family | Fixture path for each adapter | State before capture |
| --- | --- | --- |
| Button | `/fixtures/buttons-{framework}` | The Compose action count increases from zero to one. |
| Icon Button | `/fixtures/buttons-{framework}` | Add draft fires once with the default motion setting. The separate toggle changes from unselected to selected with reduced motion. The picture shows the selected toggle. |
| Card | `/cases/card/{framework}` | The approved Open details action increments the count once and reports the agent as its source. |
| Dialog | `/cases/dialog/{framework}` | Share project opens the modal. |
| Loading Indicator | `/cases/loading-indicator/{framework}` | Uploading photos changes from 76% to 50%. |
| Menu | `/cases/menu/{framework}` | File actions expands and shows the Menu with scripts active. |
| Adaptive Navigation | `/cases/navigation/{framework}` | Search replaces Home as the sole current destination. |
| Switch | `/cases/switch/{framework}` | Notifications turns on and its form checkbox becomes checked. |
| Text Field | `/cases/text-field/{framework}?font=device` | The display name changes from Ada to Nadia and the count updates to five. |

The Text Field route uses the SDK’s device fonts. Without `?font=device`, the local picture tests load the pilot Roboto font from devenv.

The checks use in-page button activation, the fixture agent for Card and Text Field, and the fixture progress setter for Loading Indicator. The separate script-blocked Menu checks still require WebDriver wheel input. Each picture target must settle with stable bounds inside the viewport. The Dialog check waits for both the panel and its backdrop. The center and each quadrant center must hit the target or one of its descendants. The runner decodes the element screenshots and rejects blank pictures, differing dimensions and any difference in RGBA pixels within the session.

After capturing each original element PNG, the runner sets the target’s opacity to zero without moving it or changing focus. It waits two animation frames and captures the same bounds again. A size change or identical decoded pixels fails the check. This catches opaque covers that ignore pointer events. Only the original PNGs enter the artifacts and adapter comparison. A mismatch reports the number and inclusive bounds of differing pixels, counting a pixel present in only one image as a difference.

Each of the six script-blocked Menu checks sends four wheel ticks in one command and immediately starts the three-second wait for the last action to come into view. For MENU-08, the runner then opens a fresh script-blocked Svelte LTR iframe. It saves three `menu-svelte-ltr-*.png` originals before wheel input, after the first tick and after at least two seconds idle following the fourth tick. The log records capture request times relative to the first wheel command, scroll offsets, popup dimensions, scrollbar gutter widths and PNG dimensions. A zero-width gutter can accompany an overlay scrollbar. Inspect the pictures for thumb visibility. These observations leave the count at 48 checks.

Find the runner image, OS, browser and driver versions, and check output in each job summary and `browser-verification-<target>` artifact. A lost WebDriver window or session fails the job as a runner failure. See the [browser verification report](../../reference/reviews/browser-verification.md) for the original MEW-Q001 run [52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608), measured coverage and outstanding OD-06 and OD-10 gaps. [Archived EPIC-L probe tickets](../../.constitution/tasks/completed/EPIC-L-actions-browser-probe.yaml) · [Browser conformance decision](../../.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

## Run the Mobile Safari probe

Select `group=ios-18` for an iPhone 16 Simulator on iOS 18.5 or `group=ios-latest-installed` for an iPhone 17 Simulator on the newest installed runtime available. Each dispatch runs only the selected simulator. To check both, dispatch the workflow twice. Read the actual runtime and Safari build in each job summary.

The [launcher](ios.sh) starts Safari before opening the pilot URL on the iPhone 17. If opening the URL times out with POSIX error 60, the launcher waits for the original request to reach the fixture host. The probe requires that connection before testing input.

[XCUIAutomation](MenuTouch.swift) warms up Safari with a tap outside the pilot control. A 100 ms press on the neutral foreground control must produce trusted touch start, touch end and click events in one contact. Each XCTest case reads the confirmed pilot status from the host. Neither warm-up input counts toward the 12 Menu cases. The runner locates the viewport using a reference strip outside the fixture, checks the rounded screen width at 3× and verifies crop dimensions and two background samples. A covered margin can fail a case even when the page receives the touch.

The [observer](ios.ts) checks each adapter in both directions. A trusted gesture must finish without cancellation and reach its target within three seconds of the first touch. In the activated 360 × 600 CSS px frame, tapping Show preview must produce a trusted click and clear the check. In the script-blocked 280 × 280 frame, an upward drag must scroll to within one CSS pixel of the end or beyond, expose all of Grid and hit its center. A second drag after partial movement shares the original deadline.

Elastic overscroll can satisfy the timed check. The runner then allows up to three seconds for the final offset to stay in bounds within one CSS pixel of the end for at least 120 ms, with Grid visible and hittable. It checks the offset, visibility and hit again after capture before scrolling individual rows into view.

A complete job requires 12 passes and 24 fixture pictures. Download `browser-verification-<target>` and inspect the log and original PNGs. Compare dimensions and decoded pixels separately across adapters for each gesture, direction and phase. Record missing captures and failures alongside the [simulator results](../../.constitution/evidence/MEW-W002/safari.md).

## Configure the runner

Set these variables in the shell that runs the command. Keep any credentials in that shell environment.

| Variable | Value | When required |
| --- | --- | --- |
| `WEBDRIVER_PICTURE_DIR` | Existing directory for the 27 adapter pictures and three Menu observations. | Optional locally. The hosted launcher sets it. |
| `WEBDRIVER_URL` | WebDriver server base URL, including any path prefix such as `/wd/hub`. HTTPS is required outside loopback. | Every run |
| `WEBDRIVER_FIXTURE_URL` | Loopback fixture URL. The browser must also reach the runner’s loopback proxy. | All targets except `local` |
| `WEBDRIVER_FIREFOX_VERSION`, `WEBDRIVER_CHROME_VERSION`, `WEBDRIVER_EDGE_VERSION` | Exact version for the selected browser. | Firefox, Chrome or Edge respectively |
| `WEBDRIVER_AUTHORIZATION` | Value of the HTTP `Authorization` header, if the endpoint uses one. | When required by the endpoint |
| `WEBDRIVER_LOCAL_CAPABILITIES` | JSON object of capabilities for `local` mode. The runner defaults to Chrome. | Optional |
| `WEBDRIVER_SAFARI_CAPABILITIES` | JSON object of additional capabilities for Safari. The runner requests Safari on macOS. | Optional |
| `WEBDRIVER_FIREFOX_CAPABILITIES` | JSON object of additional capabilities for Firefox. The workflow sets `moz:firefoxOptions` to select the pinned binary and headless mode. | When the selected binary or other options require it |
| `WEBDRIVER_CHROME_CAPABILITIES` | JSON object with `goog:chromeOptions` for the Chrome binary and headless mode. | Optional |
| `WEBDRIVER_EDGE_CAPABILITIES` | JSON object of additional capabilities for Microsoft Edge. The workflow sets `ms:edgeOptions` for headless execution. | Optional |

To run Safari and Firefox against an endpoint that supports both, use `pnpm conformance:cloud`. Append `safari`, `firefox`, `chrome`, `edge`, or `local` to run one target.
