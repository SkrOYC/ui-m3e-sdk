# GitHub Actions browser coverage probe

## Effort budget

`MEW-L002` has two story points. The probe is planned. Spend the budget on the smallest browser sessions that can establish the coverage route.

## Question and baseline

OD-06 asks which required real browsers GitHub Actions can drive and which cases remain due. EPIC-H delivered an in-page WebDriver runner and recorded local browser observations. The owner selected GitHub Actions as the available environment. [Decision register](../reports/open-decisions.yaml) · [Local browser observations](../evidence/MEW-H003/observations.md) · [Archived provider probe](SPK-MEW-H007.md)

## Probe

Serve the fixture on the runner. Identify the available macOS image and native Safari driver. Select the Firefox version from the release-relative NFC-05 window, and measure it through a compatible driver on Linux. Run one existing in-page check on each target and report the image, OS, browser, driver, fixture route, and result. Record the remaining desktop and mobile browser coverage. [Browser verification decision](../tech-spec/adrs/ADR-0008-conformance-and-browsers.md)

Observed runs and the resulting recommendation are due during execution. If a runner cannot start a required session, record the exact target, setup, steps, and observed failure or unavailability so the attempt is reproducible. Route the evidence to Stage 3 and the owner. The final browser gate remains open for missing cases.

## Downstream impact

The results inform ADR-0008 and ADR-0009 and the full verification in `MEW-Q001`. Keep the local repairs and readiness measurements runnable while the required browser coverage is investigated.
