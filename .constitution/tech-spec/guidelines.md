---
verification_commands:
  - { name: lint, command: pnpm lint, exists: false }
  - { name: format, command: pnpm format:check, exists: false }
  - { name: typecheck, command: pnpm typecheck, exists: false }
  - { name: test, label: unit, command: pnpm test, exists: false }
  - { name: build, command: pnpm build, exists: false }
  - { name: other, label: packed-packages, command: pnpm verify:packages, exists: false }
  - { name: other, label: reference-drift, command: pnpm intake:check, exists: false }
  - { name: test, label: browsers, command: pnpm conformance, exists: false }
  - { name: test, label: oldest-chromium, command: pnpm conformance:oldest, exists: false }
  - { name: probe, label: cloud-browsers, command: pnpm conformance:cloud, exists: false }
  - { name: bench, label: size, command: pnpm size, exists: false }
  - { name: docs, command: pnpm site:build, exists: false }
layout:
  - { path: devenv.nix, purpose: "Toolchain and test browsers", exists: true }
  - { path: pnpm-workspace.yaml, purpose: "Workspace packages and the version catalog", exists: false }
  - { path: reference, purpose: "Pins, checksums, saved design values, Deviations, and shape vectors (BND-01)", exists: false }
  - { path: tools, purpose: "Reference intake and generators", exists: false }
  - { path: packages/core/src/theme, purpose: "Theme generation and contrast checks (BND-02)", exists: false }
  - { path: packages/core/src/settings, purpose: "Region settings and saved choice (BND-03)", exists: false }
  - { path: packages/core/css, purpose: "Component stylesheets and custom properties (BND-04)", exists: false }
  - { path: packages/core/src/blocks, purpose: "Building Blocks and the shape math (BND-05)", exists: false }
  - { path: packages/core/src/descriptions, purpose: "One description per component (BND-06)", exists: false }
  - { path: packages/core/src/behaviors, purpose: "Behavior for Material-only components (BND-12)", exists: false }
  - { path: packages/core/src/diagnostics, purpose: "Report catalog and development reporter (BND-11)", exists: false }
  - { path: packages/svelte, purpose: "Svelte adapter (BND-07)", exists: false }
  - { path: packages/react, purpose: "React adapter (BND-07)", exists: false }
  - { path: packages/web, purpose: "Web components adapter, server markup, and ahead-of-time markup (BND-07)", exists: false }
  - { path: packages/symbols, purpose: "Symbol scan and font subset (BND-09)", exists: false }
  - { path: packages/testing, purpose: "Checks teams run (BND-08)", exists: false }
  - { path: conformance, purpose: "Fixture pages, Release Gate checks, pictures, and the oldest-browser project (BND-08)", exists: false }
  - { path: site, purpose: "Documentation site (BND-10)", exists: false }
  - { path: skills, purpose: "Installable instructions for Coding Assistants (BND-10)", exists: false }
  - { path: .github/workflows, purpose: "Hosted checks, Release, cloud browsers, and site deployment", exists: false }
commit_convention: "A type prefix (feat, fix, docs, chore, refactor, test) and an imperative subject, then a full body that explains what changed and why. No tool attribution. Prose isn't hard-wrapped."
---
# Guidelines

## Development model

Source: rulings T3 to T6 in `reports/2026-11-29-interview-techspec.md`.

- The owner and the agents the owner directs change the code. Issues are welcome; outside pull requests aren't solicited during preview.
- Every check runs locally in the devenv environment and on the hosted service for every change. The hosted jobs run inside the same devenv environment.
- A Release is built and published only from the hosted service, with provenance. The cloud browser run must pass first. Test workflows and the Release workflow are separate files.
- Source hosting is GitHub, public once OD-01 is closed.

## Coding standards

- ESM only. TypeScript in strict mode with `isolatedDeclarations`. Code that ships to a browser or a server imports nothing from `node:`; only command-line tools do.
- Comments are rare: a browser quirk, an accessibility rule, or a trade-off, in one or two lines.
- Tests assert behavior through public surfaces. No coverage quota and no test per ticket.
- Stylesheets: every selector starts with the library marker; option and state qualifiers sit inside `:where()`; no literal design value appears outside generated files; logical properties only.
- Never guess a tool's configuration. Check its public reference, and verify nixpkgs names with `devenv search`.

## Verification

- `pnpm conformance` drives real fixture pages for each Launch Framework in Chromium, Firefox, and WebKit, so it covers the shipped component surface without a separate recipe.
- `pnpm verify:packages` packs with pnpm, fails if a packed manifest contains `workspace:` or `catalog:`, and installs the tarballs into consumer projects.
- **Local limit:** real Safari and the oldest Firefox can't run on this platform. `pnpm conformance:cloud` covers them before a Release (T18). WebKit from nixpkgs is an early signal, not Safari.
- Pictures are produced only inside devenv, with fonts kept for tests, and the owner reviews every update.

## Releases

- Changesets with one fixed group; every package shares one version.
- Pack with `pnpm pack`, then `npm publish <tarball>` through trusted publishing. Never pack or publish with npm inside a package directory (`SPK-MEW-OD005`).
- Release notes name the verified Foundation Library version and the Material Reference, and carry an adaptation note for every breaking or appearance change.

## Documentation for teams

State these in the setup guide, from `SPK-MEW-OD005`: Yarn doesn't install peers; a Vite development build needs `NODE_ENV=development` for development reports; Bun's bundler includes them unless given `--production`.
