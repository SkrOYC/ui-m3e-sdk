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

## Run on the selected service

Provider selection, credentials, fixture reachability, and live browser verification depend on the MEW-H007 spike. The spike measures desktop macOS Safari and the oldest Firefox required by the 30-month release window in NFC-05. Use the fixture route and Firefox version measured in the spike.

Set these variables in the shell that runs the command. Keep any credentials in that shell environment.

| Variable | Value | When required |
| --- | --- | --- |
| `WEBDRIVER_URL` | WebDriver server base URL, including any path prefix such as `/wd/hub`. Use HTTPS for the selected service. HTTPS is required outside loopback when `WEBDRIVER_AUTHORIZATION` is set. | Every run |
| `WEBDRIVER_FIXTURE_URL` | Base URL of the fixture server as reachable from the browser. | Live runs |
| `WEBDRIVER_FIREFOX_VERSION` | Exact Firefox version measured for the release in MEW-H007. | Firefox runs |
| `WEBDRIVER_AUTHORIZATION` | Value of the HTTP `Authorization` header, if the endpoint uses one. | When required by the endpoint |
| `WEBDRIVER_SAFARI_CAPABILITIES` | JSON object of additional capabilities for Safari, including any provider-specific options. The runner requests Safari on macOS. | When required by the endpoint |
| `WEBDRIVER_FIREFOX_CAPABILITIES` | JSON object of additional capabilities for Firefox, including any provider-specific options. The runner requests the exact configured version. | When required by the endpoint |

Run both browsers with `pnpm conformance:cloud`. Append `safari` or `firefox` to run one browser. The runner rejects a Safari session outside macOS and a Firefox session that reports a different version. The Firefox check requires CSS `@scope` to be unavailable for the region motion observation. If the service cannot supply the required Firefox version, record the service's available version and route the coverage gap through MEW-H007.
