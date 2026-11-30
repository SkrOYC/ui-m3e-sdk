# Interview record: Tasks

- **Date:** 2026-11-30
- **Target:** Tasks (Stage 4), Greenfield. Upstream: `prd/` v0.2.2, `architecture/` v0.0.4, `tech-spec/` v0.0.2 (patched to v0.0.3 in this pass).
- **Channel and format:** as in the earlier records. Full sweep; 0 reconnaissance subagents (no source code yet); up to 3 spikes by agreement (none run); options with reasoning on every question.

## Rulings

"Departure" marks where the owner didn't take the recommendation.

| # | Question | Ruling | Note |
| :--- | :--- | :--- | :--- |
| K1 | Planning horizon | Through First Tier release readiness | Recommended. Remaining Material Component Families (CAP-025), Extensions (CAP-026), the full shape library (CAP-009), and P2 extras wait for a Stage 4 Evolution pass after First Tier measurements (B9) and real `INFO-CAL` actuals. |
| K2 | First Tier Component Family roster (CAP-024) | Lean 8-family proof: Button + Icon Button, Text Field, Switch, Card, Menu, Dialog, Adaptive Navigation, Loading Indicator | Recommended. FAB, Split Button, Button Group, Checkbox, and Radio defer to Tier 2. |
| K3 | Borderline capabilities in First Tier | Include compact Density Levels (CAP-039, CAP-040), locale propagation and formatting plumbing (CAP-038), and design-your-own guidance in the Coding Assistant skill (CAP-046) | Recommended. Follows B5 and avoids retrofitting stylesheets later. |
| K4 | Epic parallelism and slicing | Moderate waves: serial tooling, foundation, and Button pilot, then a 3-lane parallel Wave 4, then integration, documentation, packaging, and Release readiness | Recommended. |
| K5 | Human review (NFC-01) and Release promotion cadence | Automated epics reach `preview` with automated gates and picture baselines; one end-of-Tier human review and B9 measurement gate precedes promotion to `released` | Recommended. |
| K6 | External-service proofs while the repository is private pending OD-01 | Isolate live cloud-browser (OD-06), npm provenance stub, and deploy checks in the final Release epic with explicit stop conditions | Recommended. Keeps earlier waves credential-free and offline-friendly. |
| K7 | Epic ordering | Framework default: core and components first (Svelte-first per A4 inside each component epic); documentation site and Release after components | Recommended. |
| K8 | Documentation site hosting (amends T8) | GitHub Pages (`github.io`), with Cloudflare kept as a future option | Owner note. Removes Cloudflare account setup from First Tier; applied in Stage 3 patch `v0.0.3`. |
| K9 | Working package scope and `data-<prefix>` while OD-01 stays open | `@ui-m3e-sdk/*` and `data-ui-m3e`, centralized in one constant or generator, with `"private": true` until OD-01 closes; `MEW` stays internal to `.constitution/` | Departure. Recommended was `@mew-internal/*` and `data-mew`. Owner disliked `mew` in code names. |
| K10 | Handling OD-06 and `pnpm conformance:cloud` | Keep OD-06 open (all three open-source cloud tiers require a public repository URL, sequencing live verification after OD-01); plan `pnpm conformance:cloud` as an `open`-certainty ticket in `EPIC-H` gated on OD-01 and `SPK-MEW-OD006` | Recommended. |
| K11 | Concurrency mechanics (`constitution.yaml#concurrency`) | `worktree: .worktrees/epic-<ID>`, `branch: feat/epic-<id>-<slug>`, `merge: rebase` | Departure from sibling worktree path. MEW-A001 adds `.worktrees/` to `.gitignore`. |
| K12 | Linting and formatting toolchain (amends Stage 3) | Replace `@biomejs/biome` with `oxlint` (`1.96.0`), `oxlint-tsgolint` (`7.0.2009`, `options.typeAware: true`), `oxfmt` (`0.81.0`), and `ultracite` (`8.3.2`) presets (`ultracite/oxlint/core`, `react`, `vitest`, `ultracite/oxfmt`) run directly via Oxc without the `ultracite` CLI; enforce CSS invariants (no literal design values outside generated files, ADR-0003 selectors) with a repository check in `pnpm lint`; keep `svelte-check` for Svelte templates | Owner note plus Recommended Oxc configuration. Applied in Stage 3 patch `v0.0.3`. |
| K13 | Epic graph, acceptance model, and constitution housekeeping | Approve 8-epic, 6-wave plan (`EPIC-A` to `EPIC-H`), `guidelines.md` acceptance model (no extra `live_probe` recipes), `constitution.yaml#diff_exclusions` additions (`pnpm-lock.yaml`, `reference/values/**`, `conformance/**/*.png`), Stage 3 patch (`TS-002` owners, K8, K12), and Stage 4 pass | Recommended. |

## Pinned sources

Checked 2026-11-30.

| Id | Source | Version | Supports |
| :--- | :--- | :--- | :--- |
| V1 | https://www.browserstack.com/docs/automate/selenium/select-browsers-and-devices; https://www.browserstack.com/docs/automate-self-hosted/getting-started/browsers-and-versions; https://www.browserstack.com/docs/automate/api-reference/selenium/browser; https://www.browserstack.com/open-source | 2026-11-30 | Desktop macOS Safari via Selenium/W3C; Firefox 111.0–139.0 listed in the Selenium table (the cloud grid is queryable via `GET /automate/browsers.json`; the exact cloud floor is unverified); the open-source tier requires a public project URL. |
| V2 | https://docs.saucelabs.com/web-apps/macos-apple-silicon/; https://docs.saucelabs.com/web-apps/quarterly-browser-updates/; https://saucelabs.com/doc/support-policy | 2026-11-30 | Real macOS Safari 18, 26, and 27 via Selenium/WebDriver; explicit `browserVersion` supported (the exact old-Firefox floor is unconfirmed); Open Sauce requires a public repository URL. |
| V3 | https://www.testmuai.com/support/docs/supported-browsers-and-operating-systems-for-the-web-interface/; https://www.testmuai.com/open-source/ | 2026-11-30 | LambdaTest (rebranded TestMu AI): desktop macOS Safari 12+ via Selenium, macOS Firefox 71–162; the open-source tier requires a public repository URL. |
| V4 | https://www.ultracite.ai/providers/oxlint; https://www.ultracite.ai/docs/configuration; https://www.ultracite.ai/docs/usage; https://www.ultracite.ai/docs/languages | 2026-11-30 | `oxlint.config.ts` extends `ultracite/oxlint/*` with `options: { typeAware: true }` via `oxlint-tsgolint`; `oxfmt.config.ts` spreads `ultracite/oxfmt`; Oxfmt formats TS, JS, JSX, TSX, JSON, CSS, HTML, Markdown, and YAML; Oxlint lints JS, TS, JSX, TSX, and `<script>` blocks (not CSS). |
| V5 | npm registry (`oxlint`, `oxfmt`, `ultracite`, `oxlint-tsgolint`) | `1.96.0`, `0.81.0`, `8.3.2`, `7.0.2009` | Direct Oxc toolchain versions and `ultracite` preset exports (`./oxlint/*`, `./oxfmt`). |

## Authorization and stop boundary

- **Authorized:** write this interview record and the `open-decisions.yaml` update, apply the Stage 3 patch (`tech-spec/` v0.0.3), write Stage 4 (`tasks/` v0.0.1 and `constitution.yaml`), run `render` and `validate`, commit separately on `chore/init-constitution`, run an isolated review (returned directly, no review file), fix any grounded findings, then pause.
- **Stop:** after the isolated review and fixes. Do not push, open a pull request, or start execution.
