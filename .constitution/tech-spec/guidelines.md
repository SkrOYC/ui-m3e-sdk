---
verification_commands:
  - name: lint
    command: pnpm lint
    exists: true
  - name: format
    command: "pnpm format:check"
    exists: true
  - name: typecheck
    command: pnpm typecheck
    exists: true
  - name: test
    label: no-browser
    command: pnpm test
    exists: true
  - name: build
    command: pnpm build
    exists: true
  - name: other
    label: packed-packages
    command: "pnpm verify:packages"
    exists: true
  - name: other
    label: reference-drift
    command: "pnpm intake:check"
    exists: true
    owner: MEW-B001
  - name: test
    label: browsers
    command: pnpm conformance
    exists: true
  - name: test
    label: oldest-chromium
    command: "pnpm conformance:oldest"
    exists: true
  - name: probe
    label: cloud-browsers
    command: "pnpm conformance:cloud"
    exists: true
  - name: other
    label: release-rules
    command: "pnpm release:check"
    exists: true
  - name: other
    label: review-motion
    command: "pnpm review:motion"
    exists: true
  - name: bench
    label: size
    command: pnpm size
    exists: true
  - name: docs
    command: "pnpm site:build"
    exists: true
  - name: other
    label: prose-evals
    command: "pnpm eval:prose"
    exists: true
layout:
  - path: devenv.nix
    purpose: Toolchain and test browsers
    exists: true
  - path: pnpm-workspace.yaml
    purpose: Workspace packages and the version catalog
  - path: reference
    purpose: "Pins, checksums, saved design values, Deviations, and shape vectors (BND-01)"
    exists: true
  - path: tools
    purpose: "Reference intake, generators, linters, evals, and documentation generation (BND-01, BND-10)"
  - path: tools/generators
    purpose: "Node-only CSS, baseline, and shape-morph generators moved out of packages/core/src (F-02)"
  - path: tools/lint
    purpose: "Repository CSS and cross-package import boundary checks (ADR-0003, F-03)"
    exists: true
  - path: tools/evals
    purpose: "Repository-internal blinded prose evaluation harness for CLAUDE.md, guidelines.md, and skills/ (F-08, N11)"
  - path: tools/review-motion
    purpose: Official video and SDK recording contact sheets for Component Family review (BND-08)
  - path: packages/core/src/theme
    purpose: Theme generation and contrast checks (BND-02)
    exists: true
  - path: packages/core/src/settings
    purpose: Region settings and saved choice (BND-03)
    exists: true
  - path: packages/core/css
    purpose: Component stylesheets and custom properties (BND-04)
    exists: true
  - path: packages/core/src/blocks
    purpose: Building Blocks and the shape math (BND-05)
    exists: true
  - path: packages/core/src/descriptions
    purpose: One description per component (BND-06)
    exists: true
  - path: packages/core/src/behaviors
    purpose: Behavior for Material-only components (BND-12)
  - path: packages/core/src/diagnostics
    purpose: Report catalog and development reporter (BND-11)
    exists: true
  - path: packages/svelte
    purpose: Svelte adapter (BND-07)
  - path: packages/react
    purpose: React adapter (BND-07)
  - path: packages/web
    purpose: "Web components adapter, server markup, and ahead-of-time markup (BND-07)"
  - path: packages/symbols
    purpose: Symbol scan and font subset (BND-09)
  - path: packages/testing
    purpose: Checks teams run (BND-08)
  - path: conformance
    purpose: "Fixture pages, Release Gate checks, and pictures (BND-08)"
  - path: site
    purpose: Documentation site (BND-10)
  - path: skills
    purpose: Installable instructions for Coding Assistants (BND-10)
  - path: ".github/workflows"
    purpose: GitHub Actions workflows
commit_convention: "A type prefix (feat, fix, docs, chore, refactor, test) and an imperative subject, then a full body that explains what changed and why. No tool attribution. Prose isn't hard-wrapped."
---
# Guidelines

## Development model

Source: rulings T3 to T6, T8, and T18 in `reports/2026-11-29-interview-techspec.md`, and K8 and K12 in `reports/2026-11-30-interview-tasks.md`.

- The owner and the agents the owner directs change the code. Issues are welcome; outside pull requests aren't solicited during preview.
- Run local checks in devenv. The [CI workflow](../../.github/workflows/ci.yml) runs one `wave-1` job on pull requests matching its path filters. It checks lint, formatting, types, reference intake, package and site builds, unit tests, size, packed packages and Release rules. Manual dispatch adds `pnpm conformance` and `pnpm conformance:oldest`. Running the hosted jobs inside devenv is the designers' choice, not a ruling.
- Workflows pin each action by commit SHA with the version tag in a comment. MEW-H002 (`9a2841b`) pinned the original nine actions. EPIC-L added `oven-sh/setup-bun`. The [browser-verification.yml workflow](../../.github/workflows/browser-verification.yml) provisions pnpm 12.9.0 from `packageManager` through `pnpm/action-setup`, Node.js 24.22.2 through `actions/setup-node` and Bun 1.4.4 through `oven-sh/setup-bun`. Each job runs a frozen install and builds the conformance fixture dependencies without loading devenv. This EPIC-L provisioning choice remains subject to owner confirmation.
- A Release is built and published only from GitHub Actions. Test workflows and the Release workflow are separate files.
- The documentation site deploys to GitHub Pages (github.io); Cloudflare remains a future option (K8).
- GitHub hosts the public `SkrOYC/ui-m3e-sdk` repository (OD-01).
- Prefer existing library code, platform capabilities, and local generation for new work where they satisfy fidelity and compatibility. Evaluate external packages by the behavior they supply and the maintenance and consumer cost they add. Use pinned upstream source for reference generation where it makes the result reproducible.

## Coding standards

Source: rulings T3 to T6, T8, and T18 in `reports/2026-11-29-interview-techspec.md`, K12 in `reports/2026-11-30-interview-tasks.md`, and N1 to N11 in `reports/2026-12-27-interview-tasks.md`. Rules tagged with F-02 through F-09 below were planned for EPIC-U (`MEW-U001`–`MEW-U007`) and are in force since EPIC-U merged in pull request #29. The Stage 3 alignment pass after EPIC-U records them as built.

- ESM only. TypeScript in strict mode. Code that ships to a browser or a server imports nothing from `node:`. Implemented (F-02, `MEW-U001`, pull request #29): Node-only generator scripts live under `tools/generators/`, which has its own `tools/generators/tsconfig.json`, rather than `packages/core/src/`, and `oxlint` bans `node:*` imports in browser/server-shipped package source (`packages/{core,react,svelte,web}/src/**` outside test files; `packages/symbols/src/**` is a Node-only build tool and is explicitly exempt).
- Implemented (F-03, N9, `MEW-U002`, pull request #29): packages import siblings only through declared package entrypoints, never via relative paths across package boundaries (including tests). Cross-package import boundaries are enforced by `oxlint` rules plus a zero-dependency boundary checker under `tools/lint/` (`tools/lint/check-boundaries.ts`), without `dependency-cruiser`. The boundary check is scoped to `packages/*` source and tests; relative imports into `packages/` from `conformance/` and `tools/` are outside it (EPIC-U follow-up R4).
- Implemented (F-04, `MEW-U003`, pull request #29): `oxlint` bans raw `setTimeout`, `setInterval`, and `Date.now` in shipped package source outside vetted platform helpers (`createFillScheduler` in `packages/web/src/internal/fill-scheduler.ts`, shared by the web Button, Card, Dialog, Menu, and Switch fill paths, and the injectable `nowMilliseconds` default clock in `packages/core/src/blocks/spring.ts`).
- Implemented (F-07, `MEW-U005`, pull request #29): use branded string types for critical string domains (CSS custom property names and marker attributes) and `satisfies never` exhaustiveness checks on discriminated switches in shared logic. `packages/core/src/theme/brands.ts` defines `CssCustomPropertyName` and `MarkerAttributeName`, built by `cssCustomPropertyName` and `markerAttributeName`, and exports them additively from the existing core Theme entry.
- Comments are rare: a browser quirk, an accessibility rule, or a trade-off, in one or two lines.
- Tests assert behavior through public surfaces. No coverage quota and no test per ticket.
- Core's `sideEffects` list in `packages/core/package.json` covers the shipped stylesheets and JavaScript outside the Theme and vendored color modules. This lets bundlers omit unused modules in those two areas while retaining development initialization through public imports. Keep the patterns aligned with the packed paths when adding modules with initialization. [Packed consumer measurements](../evidence/MEW-M001/observations.md#package-metadata)
- No literal design value appears in a stylesheet outside generated files. ADR-0003 holds the selector rules.
- `pnpm lint` runs `oxlint` directly (extending `ultracite/oxlint/core`, `react`, and `vitest` with `options.typeAware: true` via `oxlint-tsgolint`) and the repository CSS check (`tools/lint/check-css.ts`) for the selector start, `:where()` qualifiers, unlayered rules, and literal design values in ADR-0003; since EPIC-U merged (pull request #29, `MEW-U001`–`MEW-U004`), `pnpm lint` also enforces the `node:*`, cross-package boundary, and raw timer/clock `oxlint` rules, teaching remediation messages in `tools/lint/css-checker.ts`, the zero-dependency boundary check (`tools/lint/check-boundaries.ts`), and `knip` for unused exports and unused files (F-02, F-03, F-04, F-06). `pnpm format:check` runs `oxfmt --check` with the `ultracite/oxfmt` preset. Never invoke the `ultracite` CLI.
- Never guess a tool's configuration. Check its public reference, and verify nixpkgs names with `devenv search`.

## Verification

Choose local checks in proportion to the change. Cover the behavior, packages, and artifacts the change can affect, including downstream callers of shared code. Scope tests and other checks to those areas.

- For prose-only edits, review the diff and run `git diff --check`.
- For changes to executable examples, structured documentation, or generated output, run the relevant test, validator, or build.
- For code and configuration changes, use the relevant lint, type, test, build, and browser checks for the affected areas. Use workspace-wide checks when the change has workspace-wide effects.

ADR-0008 holds the browser strategy. What each command covers:

- `pnpm test` runs Vitest suites that need no browser, including `fast-check` property-based tests for pure color, shape, settings, and token invariants (F-05) and `fast-check` `fc.commands` / `fc.modelRun` state-machine model tests proving Dialog, Menu, and Navigation invariants with no JVM or Nix runtime addition (F-09, N10).
- Repository-internal blinded prose evaluations live under `tools/evals/` (`pnpm eval:prose`), respecting `product/out-of-scope/live-tool-server.md`. The harness runs on demand or when `CLAUDE.md`, `guidelines.md`, or `skills/` change, and scores outputs deterministically with `pnpm typecheck`, `pnpm lint`, and `pnpm test`; it is not a mandatory live-LLM pull-request gate (F-08, N11).
- `pnpm conformance` drives real fixture pages for each Launch Framework, including a fixture application built with the symbols tool, so it covers the component surface, the server markup step, and the symbols tool without a separate recipe.
- `pnpm verify:packages` packs the SDK, rejects `workspace:` and `catalog:` in packed manifests, and checks that each tarball includes its documentation. It installs the tarballs with npm, pnpm, Yarn, and Bun and verifies one copy of Core and the Foundation Library per install. The packed Vite browser fixture checks stylesheet loading, duplicate Core registration in development, and structured Theme contrast results in both modes. The command also checks production diagnostic stripping in Vite and Bun.
- Package verification also checks that each tarball contains `LICENSE` and declares `Apache-2.0` in its manifest. The core tarball must also include its third-party `NOTICE`.
- `pnpm release:check` rejects a major version before the Foundation Library reaches 1.0, a minor version with no adaptation note, and a description marked released without passing gates and approved evidence of full applicable coverage.
- The documentation site's live examples and the installable instructions are built but have no live checks.
- The [hosted launcher](../../conformance/cloud/hosted.sh) runs `pnpm conformance:cloud` with one browser argument per desktop job. The command alone defaults to Safari and Firefox. The default manual dispatch (`group=standard`) uses bundled Safari and SafariDriver on `macos-26` and the floor and current Linux builds of Chrome for Testing, Edge and mainline Firefox. Dispatch `group=fallback` separately for Firefox 129–146 and one build each of Chrome and Edge per major from 127 through 130.
- On `ubuntu-24.04`, the launcher verifies SHA-256 before extracting each browser and driver download. Chrome and Edge use identical browser and driver versions except for Edge 127 and 128, which match the first three version components. All desktop Firefox targets use geckodriver 0.37.1. Check the negotiated session against the requested browser, platform and pinned Linux version.
- The launcher starts Vite on loopback port 4173 and waits for `/fixtures/harness-ready` to return `ready` before starting the driver. It checks WebDriver `/status` on loopback port 4444 before requesting a session. A [lost Safari session](https://github.com/actions/runner-images/issues/14585) is a runner failure. In-page assertion failures remain check failures. Both exit nonzero.
- Each desktop session runs 48 checks. The first 12 cover Button accessibility and touch targets, Loading Indicator server equivalence and nearest-region motion, and script-blocked Menu wheel input and hit targets in both inline directions. Inspect scrollbar visibility separately in a fresh Svelte LTR frame before scrolling, after one tick and at idle.
- The [nine family cases](../../conformance/cloud/README.md#run-on-github-actions) verify 27 state changes across the three adapters. Each settled target must pass hit tests and contribute visible pixels when compared with the same bounds at zero opacity. The nine comparisons require nonblank pictures with equal dimensions and identical decoded RGBA pixels across adapters within the session. Keep reviewed baselines separate.
- Dispatch the [Mobile Safari Menu probe](../../conformance/cloud/ios.sh) separately for `group=ios-18` (iPhone 16, iOS 18.5) or `group=ios-latest-installed` (iPhone 17, newest available installed iOS runtime). XCUIAutomation checks a separate control after a warm-up touch. In each adapter and direction, verify that tapping Show preview clears its check after activation and dragging with scripts blocked leaves Grid visible and hittable at a stationary scroll position. Inspect the pictures for obstructions and compare adapters separately for each gesture, direction and phase.
- Each job adds `verification.log` to the step summary and uploads available logs and PNGs as `browser-verification-<target>` even on failure. Record versions, failures and missing evidence in the [browser report](../../reference/reviews/browser-verification.md). Distinguish desktop, simulator, emulator and physical device results.
- `pnpm conformance:oldest` needs `LD_LIBRARY_PATH` unset when a parent process exports one, for example `env -u LD_LIBRARY_PATH direnv exec . pnpm conformance:oldest`. `devenv.nix` doesn't set the variable, and on 2026-12-03 the interactive shell didn't either: the Nix-packaged launcher wrapper of a tool started from that shell exported a value pointing at alsa-lib 1.2.16.1, the shells the tool spawned inherited it, and Chromium 125 failed to launch (`GLIBC_2.43` not found). With it unset, the suite at `47f6c07` ran 487 tests: 460 passed and 27 skipped. The 27 are the 3 Loading Indicator `motion-regions` cases in `no-scope.test.ts`, which run only in Firefox, and the 24 Menu `edge-placement` cases at 360 × 640 and 360 × 900 that skip where the anchored path is unavailable, because Chromium 125 lacks `anchor-scope` and takes the generated fallback (OD-10). EPIC-K's gate figure of 482 passed and 3 skipped was measured at `fef862b` on the EPIC-K branch, before `0f0944a` (`79dda37` on the default branch) added that skip and two `menu-anchors` cases.
- Use `pnpm size` to capture the B9 download-weight reference by package entry. For response and motion comparisons, record the workload, browser, hardware or runner, configuration, and the observed results. Repeat the same setup to investigate regressions. [B9 ruling](../reports/2026-12-03-interview-tasks.md#owner-rulings)
- A Component Family's status changes to released in a commit that names the passing run, the completed family coverage review, and the owner's approval of appearance and motion.

### Review Material 3 Expressive fidelity

Use one agent for one Component Family at a time. Set the target before implementing or revising the family. Record the date and the official examples on `m3.material.io` for every applicable variant, size, Part, content position, configuration, state, motion path, and adaptive form. Use the pinned sources to trace design values and the SDK's web contracts to verify semantics and accessibility. Confirm applicability on the web before treating a platform-specific example as required.

Drive the implementation through the live fixtures. Compare the variants and meaningful visual states with the official examples. Inspect motion at a minimum of four frames per second, raising the rate for short transitions, and check reduced motion where applicable. Inspect the visuals themselves, including the frames between the start and end of a transition. Check Parity across the Launch Frameworks against the reviewed behavior.

Use the repository-owned `pnpm review:motion` helper for one family at a time. Discover video sources from rendered official pages, accept a direct source or a local SDK recording, and produce a timestamped contact sheet using the existing Playwright browser and canvas. Wait for the browser to present each sought frame before drawing it. Preserve aspect ratio and record the source URL or recording, time range, and sampling rate. Put downloaded clips and intermediate files in a task-owned cache and clean them up after review. Save only the evidence needed for the family record. Use the existing browser toolchain with no additional package dependency.

Keep one concise record per family. Link each applicable requirement to a verified case or an open gap. Record approved Deviations with their rationale. A family stays in preview while required coverage is missing or unverified. The owner reviews the evidence before promotion.

## Early grounding

Each item is the cheapest run that settles an assumption, and the work it holds.

| Question | Run | Expected | Holds |
| :--- | :--- | :--- | :--- |
| Does a pnpm-packed tarball publish with provenance? | The Release workflow, publishing one stub package under a throwaway name | npm shows the provenance attestation | The Release workflow |
| Which GitHub Actions runners can cover the required browsers? | OD-06's spike | Native Safari and the release-floor Firefox each execute an in-page check. Record actual versions, the fixture route, and uncovered browsers. | Supported-browser Release Gate |
| Does the reader accept every token file? | `pnpm intake:check` on the pinned commit | No unknown form | Every stylesheet |
| Can the pinned Kotlin shape source run to produce vectors? | One shape and one morph, from a JVM added to devenv | Vectors written | The shape port |
| Does one picture serve all three Launch Frameworks? | `pnpm conformance` on the button | 0 pixel difference between frameworks | The picture baseline layout |
| Does the React adapter stay small and hydrate to equal markup? | The spike's two components in React | The equivalence check passes | The React adapter for the First Tier |
| Does adaptive navigation fit a description? | Describe the navigation component first in its Tier | No field is missing | The remaining descriptions |
| Do pictures match between a developer machine and GitHub Actions? | One picture on both | Identical | Hosted picture checks |

## Planned devenv additions

Planned, not in `devenv.nix` yet: a local WebDriver driver for `pnpm conformance:cloud local`, either `chromedriver` or `geckodriver` from nixpkgs. EPIC-L's local probe built chromedriver and Chromium outside devenv from the locked nixpkgs revision. Verify each name with `devenv search` before adding it.

Yarn, Bun, a JDK and Kotlin, and the second nixpkgs input for the oldest Chromium are already in `devenv.nix` and `devenv.yaml`.

## Documentation for teams

State these in the setup guide, from `SPK-MEW-OD005`: Yarn doesn't install peers; a Vite development build needs `NODE_ENV=development` for development reports; Bun's bundler includes them unless given `--production`.
