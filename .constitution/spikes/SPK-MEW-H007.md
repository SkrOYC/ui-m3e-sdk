# Spike report: MEW-H007 Cloud browser service and driver

## Effort budget

- **Budget:** 2 story points
- **Spent:** not started. Planned by Stage 4 and held until the owner provides a cloud browser account.

## Question

- **Owner:** MEW-H007, closing OD-06
- **Decision this spike must produce:** which cloud browser service and which driver check real desktop Safari and the oldest Firefox NFC-05 requires before a Release.
- **Enough evidence:** one in-page check from `packages/testing` passing through a standard WebDriver session in real desktop macOS Safari and in the oldest required Firefox on one service, with the versions that service actually offers.

## Context and objective

- **Triggering upstream file or section:** `.constitution/reports/open-decisions.yaml#OD-06`, `.constitution/tech-spec/adrs/ADR-0008-conformance-and-browsers.md`, and the early grounding table in `.constitution/tech-spec/guidelines.md`.
- **Target:** the driver boundary between the in-page checks and a remote browser the pinned Playwright can't drive.
- **Archetype / surface:** Library/SDK; the Release Gate checks in `packages/testing` and the planned `pnpm conformance:cloud` runner.

## Codebase baseline

- **State today:** the checks in `packages/testing/src` run on DOM elements with no Playwright import. The conformance fixtures expose page functions such as `window.familyReleaseGates`, and the harness that calls them is bound to Playwright (`conformance/cases/navigation/gates.ts`). `conformance/cloud` doesn't exist.
- **Discovered constraints:** the repository is public, so the open-source tiers are available. No cloud browser account exists (L4 in `reports/2026-12-02-interview-tasks.md`). BrowserStack's open-source program asks for an account and a project URL and covers Automate (W2 in the same record). The fixture pages are served by a local Vite server, so a cloud browser needs a tunnel or a public host, and devenv provides no tunnel client. The service's Firefox floor is unverified (V1 and V3 in `reports/2026-11-30-interview-tasks.md`).

## Decisive pilot or probe

- **Revision and environment:** not run.
- **Public interface and command:** query the service's browser list with the owner's credentials, establish the route from its browsers to the fixture pages, then drive one fixture page's in-page check through a standard WebDriver session in each required browser.
- **Expected observation:** the check returns the same result it returns locally under `pnpm conformance`, in desktop macOS Safari and in the oldest required Firefox.
- **Observed result:** not run.

## Options and trade-offs

- The options are OD-06's: a cloud service through a standard browser-automation driver, a cloud service through the main test tool, or no cloud run during preview. Measurements go here in counts of browsers reached and checks passed.

## Recommendation

- **Chosen option:** not yet made.
- **Why it fits:** not yet made.
- **Rejected options:** not yet made.

## Downstream impact

- **ADRs to write or update:** `tech-spec/adrs/ADR-0008-conformance-and-browsers.md`, through Stage 3.
- **Tickets unblocked:** the live run of MEW-H003. Its scaffold doesn't wait for this spike.
- **Work still held:** MEW-H003's live run until this spike reports.
- **Register entry closed:** OD-06, once the spike reports.
- **Tickets to add or split:** none known.
- **Spec edits required:** Stage 3 settles ADR-0008 from the result.
