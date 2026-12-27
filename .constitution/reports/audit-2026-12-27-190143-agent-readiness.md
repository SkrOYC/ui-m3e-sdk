# Agent-readiness audit

- Audited revision `4315daaa8c1dcef2c01c4ba5851f5c81ec039a0f` (`4315daa`)
- Audit timestamp `2026-12-27-190143` (America/Santiago, UTC-3)
- Rubric: *Designing Agent-Ready Codebases: A Stack-Agnostic Guide to Structural Trust* ([SkrOYC gist aa9710e](https://gist.github.com/SkrOYC/aa9710e61029e633f1ab9376cd871e82))
- Thorough audit across all seven deterministic layers and the nine-point structural-trust checklist.
- Repository baseline at `4315daa`: 160 non-test source files (21,540 lines), 137 inline comments (0.64% density), 0 `any` casts/annotations in `packages/`, 0 excuse comments (`TODO`/`FIXME`/`HACK`/`XXX`/`workaround`/`temporary`/`settle`), 25 lint suppression or `@ts-expect-error` lines (4 positive type tests in `descriptions.test.ts`, 5 file-wide disables in vendored/ported shape math), 26 unit/package test files, 43 Playwright/B9 conformance suites, 30-line `CLAUDE.md` (symlinked as `AGENTS.md`), 187-line `guidelines.md`, and 10 ADRs.

## Executive summary

**Verdict: 7.5 / 10 — Strong Foundation (High-Trust Monorepo with Targeted Structural Gaps).**

`SkrOYC/ui-m3e-sdk` already embodies the core thesis of the rubric better than most TypeScript monorepos: strict compiler contracts with `isolatedDeclarations` and zero `any` casts, compile-time adapter parity (`packages/core/src/descriptions/parity.ts`), multi-package-manager tarball verification (`publint --strict`, `@arethetypeswrong/cli`, and live installs across npm, pnpm, Yarn PnP, and Bun), exemplary runtime proof tooling (`@ui-m3e-sdk/testing`, exact RGBA picture baselines, motion contact-sheet CLI), zero excuse comments, and a tight 30-line `CLAUDE.md`.

The remaining gaps are concentrated in Layer 2 static JS/TS boundary and footgun lints, nine Node.js generator scripts living inside browser-shipped `packages/core/src/`, a failing `pnpm conformance` gate on HEAD CI (`#49786195277`), and the absence of property-based testing, stateful invariant models, and blinded prose evaluations. Fix the red conformance gate and isolate the Node generator scripts before scaling parallel agent waves.

## Seven-layer deterministic scorecard

| Layer | Score | Status | Summary |
| :--- | :--- | :--- | :--- |
| 1. Codebase Shape & Architecture | 80% | Partial (Strong, minor leaks) | Explicit `package.json` exports, strict TypeScript + `isolatedDeclarations`, 0 `any` casts, compile-time adapter parity (`parity.ts`). Weakened by 9 Node generator scripts living inside `packages/core/src/` and 0 branded/newtype IDs or `satisfies never` exhaustiveness guards. |
| 2. Static Analysis & Deterministic Checks | 65% | Partial | Type-aware `oxlint` (`maxWarnings: 0`), `oxfmt`, custom CSS checker (4 rules), `publint --strict`, `attw`, `size-limit`. Missing JS/TS import-boundary lints, `knip` unused-export checks, and `oxlint` footgun bans (`node:*`, `setTimeout`, `setInterval`, `Date.now`). |
| 3. Testing | 80% | Partial (Strong E2E / No Prop-Testing) | 26 unit/package test files + 43 Playwright/B9 conformance suites, 4-package-manager tarball consumer tests, cross-adapter parity, RGBA pixel baselines. Missing property-based tests (`fast-check`), fuzzing, and mutation testing. |
| 4. Formal Methods | 20% | Gap (Not Adopted) | No TLA+, Lean, Z3/SMT, or executable state-machine model specifications for multi-step stateful behaviors (Dialog, Menu, Navigation, Switch) or spring/morph invariants. |
| 5. Runtime Verification & Proof | 90% | Pass (Exemplary) | Dedicated `@ui-m3e-sdk/testing` release-gate and agent-operability package, structured dev-only diagnostics catalog with remediation text, RGBA picture comparison, motion-review frame-sheet CLI (`tools/review-motion`), and B9 readiness runner. |
| 6. Feedback Loop & Hermeticity | 65% | Partial (Devenv-Coupled / CI Red) | `devenv.nix` pins Node 24, pnpm, bun, Kotlin, JDK, Playwright, Roboto fonts, and oldest-Chromium. However, HEAD CI run `#49786195277` failed at `pnpm conformance`, and non-Nix sandboxes hit `kotlinc`/`pnpm` version friction. |
| 7. Agent Judgment (Eval-Gated Prose) | 60% | Partial (Tight Prose / No Evals) | `CLAUDE.md` (symlinked as `AGENTS.md`) is 30 lines, backed by 10 ADRs and a packaged `skills/SKILL.md` with an install smoke test. Missing blinded agent evals proving `CLAUDE.md`, `guidelines.md` (187 lines), or `skills/SKILL.md` improve outcomes. |

## 9-point agent-readiness checklist

| Criterion | Status | Evidence | Gap or note |
| :--- | :--- | :--- | :--- |
| 1. Boundaries | Partial | Clean workspace split (`packages/{core,react,svelte,web,symbols,testing}`, `conformance`, `site`, `tools`); 10 ADRs in `.constitution/tech-spec/adrs/`. | No static import-boundary enforcer. `packages/react/src/dialog/dialog.test.tsx:24` imports `../../../web/src/dialog/server.js` directly; 9 Node generator scripts with 24 `node:*` imports live inside browser-shipped `packages/core/src/`. (`packages/symbols/src/` is a Node-only build tool.) |
| 2. Public Surfaces | Pass | Every publishable package defines explicit `package.json` exports; `tools/verify-packages/archive.ts` runs `publint --strict` (L216) and `attw` (L236); `consumer.ts` installs tarballs across npm, pnpm, Yarn PnP, and Bun. | Strongest static/packaging gate in the repository. Add `knip` to catch unused internal exports before they accumulate. |
| 3. Teaching Errors | Partial | Runtime diagnostics in `packages/core/src/diagnostics/catalog.ts` pair every `DiagnosticId` with summary and remediation. Custom CSS checker (`tools/lint/css-checker.ts`) teaches `:where()` (L212) and `[data-ui-m3e` prefix (L199). | `tools/lint/css-checker.ts:283` forbids literal design values without naming the approved custom-property token pattern or ADR-0003. No custom JS/TS boundary lint messages teaching approved package entrypoints or helpers. |
| 4. Footgun Bans | Gap | `packages/core/src/blocks/spring.ts:261` already uses an injected clock (`options.nowMilliseconds`). Zero non-test/non-generator `node:*` imports in browser packages. | Bans live only in `CLAUDE.md` prose, not in `oxlint`. Five raw `setTimeout(..., 0)` fill timers exist in `packages/web/src/{button/control.ts:55,card/index.ts:113,dialog/fill.ts:171,menu/fill.ts:132,switch/index.ts:176}` without a shared vetted scheduler. |
| 5. Pattern Hygiene | Pass | 0 `any` casts/annotations in `packages/`; 0 excuse comments; 0.64% inline comment density (137 lines across 21,540 non-test source lines); no `legacy/` dumping ground. | 25 `oxlint-disable` / `@ts-expect-error` lines exist (4 `@ts-expect-error` are positive compile-time type tests in `descriptions.test.ts`; 5 file-wide disables sit in vendored/ported shape math files). |
| 6. Hermetic Feedback Loop | Partial | `devenv.nix` pins Node 24, pnpm, bun, Kotlin, JDK, Playwright browsers, fonts, and oldest-Chromium; CI runs 12 deterministic gates in `.github/workflows/ci.yml`. | HEAD CI run `#49786195277` failed at `pnpm conformance` (2026-12-16 08:29 UTC-3). Outside Nix/devenv, `intake:check` fails immediately (missing `kotlinc`) and `pnpm@12.9.0` mismatches host pnpm. |
| 7. Runtime Proof | Pass | `@ui-m3e-sdk/testing` (`packages/testing/src/agent.ts`) tests agent operability/approval/veto; `conformance/pictures/compare.ts` enforces exact RGBA pixel baselines; `tools/review-motion/` generates timestamped PNG contact sheets; packed `docs/llms.txt` acts as a machine-readable component map. | Best-in-class runtime proof story. |
| 8. Regression Locks | Partial | 26 unit/package tests + 43 Playwright/B9 conformance tests + compile-time parity tests (`packages/core/src/descriptions/descriptions.test.ts`) + upstream-watch CI drift detector. | No property-based tests (`fast-check`) or deterministic replay seeds for pure math/state kernels (`spring.ts`, `morph.ts`, `contrast.ts`, `resolve.ts`), and no mutation testing. |
| 9. Eval-Gated Prose | Gap | `CLAUDE.md` (`AGENTS.md` symlink) is concise at 30 lines (2.8 KB); `tools/docs/skill-install.test.ts` verifies `skills/SKILL.md` installation and reference links. | Zero blinded agent evals measuring whether `CLAUDE.md`, `guidelines.md` (187 lines / 15.6 KB), or `skills/SKILL.md` improve agent task success, and several prose rules in `CLAUDE.md` are not yet pushed into lints. |

## Findings

| ID | Priority | Layer | Finding | Effort | Risk |
| :--- | :--- | :--- | :--- | :--- | :--- |
| F-01 | P0 | Layer 6 — Feedback Loop | Main branch CI is red at `pnpm conformance` | S | Low |
| F-02 | P0 | Layer 1 & 2 — Boundaries | 9 Node.js generator scripts live inside browser-shipped `packages/core/src/` | M | Low |
| F-03 | P0 | Layer 2 — Static Analysis | No static JS/TS import-boundary or cross-package relative import rule | S | Low |
| F-04 | P1 | Layer 2 — Footgun Bans | 5 duplicated raw `setTimeout(..., 0)` fill timers across `packages/web/src/` | S | Low |
| F-05 | P1 | Layer 3 — Testing | No property-based tests (`fast-check`) for pure math, contrast, and token kernels | M | Low |
| F-06 | P1 | Layer 2 — Teaching Errors & Hygiene | Custom CSS lint error omits remediation; no unused-export checker (`knip`) | S | Low |
| F-07 | P2 | Layer 1 — Types & Invariants | No branded/newtype domain IDs and minimal switch exhaustiveness guards | M | Low |
| F-08 | P2 | Layer 7 — Eval-Gated Prose | No blinded agent evals for `CLAUDE.md`, `guidelines.md` (187 lines), or `skills/SKILL.md` | M | Low |
| F-09 | P2 | Layer 4 — Formal Methods | No formal models for multi-step stateful components (Dialog, Menu, Navigation) | L | Low |

### F-01 Main branch CI is red at `pnpm conformance` (P0)

- **Evidence:** GitHub Actions CI run `#49786195277` on HEAD `4315daa` (2026-12-16 08:29 UTC-3) passed `lint`, `format:check`, `typecheck`, `intake:check`, `build`, `site:build`, `test`, and `size`, and failed at `pnpm conformance` (`[chromium] cases/menu/menu.test.ts:351`, pixel diff at line 428, 8.8 s vs. ~1.5 s elsewhere; earlier `master` run `#49712044663` failed the React variant at the same line).
- **Impact:** Agents working off `master` cannot distinguish their own regressions from a pre-existing red conformance gate, weakening inner-loop trust.
- **Fix:** Root-cause and fix the timing-sensitive Menu activation screenshot flake on `master` without loosening visual tolerances, and keep CI green before scaling parallel waves.

### F-02 9 Node.js generator scripts live inside browser-shipped `packages/core/src/` (P0)

- **Evidence:** `packages/core/src/{theme/generate-base-css.ts,theme/generate-baseline.ts,blocks/shapes/generate-precomputed-morphs.ts,descriptions/{dialog,loading-indicator,menu,navigation,switch,text-field}/generate-css.ts}` carry 24 `node:*` imports plus `../../dist/` and `../../../../../reference/` imports.
- **Impact:** Execution contexts (Node build scripts vs. browser runtime) sit side by side without physical directory walls; an agent can easily copy a `node:*` import into shipped browser code.
- **Fix:** Move all nine `generate-*.ts` scripts out of `packages/core/src/` into `tools/generators/` and add an `oxlint` rule banning `node:*` inside browser/server-shipped package source (`packages/{core,react,svelte,web}/src/**` outside test files; `packages/symbols/src/**` remains exempt as a Node-only build tool).

### F-03 No static JS/TS import-boundary or cross-package relative import rule (P0)

- **Evidence:** `oxlint.config.ts` only extends `ultracite/oxlint/{core,react,vitest}` with no custom boundary rules; `packages/react/src/dialog/dialog.test.tsx:24` already imports `../../../web/src/dialog/server.js` across packages.
- **Impact:** Agents bypass package export maps via relative paths, coupling tests and adapters to private internals.
- **Fix:** Fix `packages/react/src/dialog/dialog.test.tsx:24` to import through `@ui-m3e-sdk/web` and enforce cross-package import boundaries via `oxlint` plus a zero-dependency `tools/lint/check-boundaries.ts` script emitting a teaching message naming the allowed `@ui-m3e-sdk/*` entrypoint.

### F-04 5 duplicated raw `setTimeout(..., 0)` fill timers across `packages/web/src/` (P1)

- **Evidence:** `packages/web/src/{button/control.ts:55,card/index.ts:113,dialog/fill.ts:171,menu/fill.ts:132,switch/index.ts:176}` each hand-roll `MutationObserver` + `DOMContentLoaded` + `setTimeout(..., 0)` scheduling.
- **Impact:** Copy-pasted timer lifecycle logic invites missed `clearTimeout` cleanup and nondeterministic tests in future web components.
- **Fix:** Extract a single vetted fill-scheduler helper in `packages/web/src/internal/` and ban raw `setTimeout`, `setInterval`, and `Date.now` in shipped package source outside vetted platform helpers (preserving `packages/core/src/blocks/spring.ts`'s injectable `nowMilliseconds` default clock as a vetted helper).

### F-05 No property-based tests (`fast-check`) for pure math, contrast, and token kernels (P1)

- **Evidence:** `packages/core/src/blocks/{spring.ts,shapes/morph.ts,shapes/rounded-polygon.ts}`, `packages/core/src/theme/contrast.ts`, and `packages/core/src/settings/resolve.ts` rely solely on example-based unit tests; zero `fast-check`, fuzz, or mutation tests exist.
- **Impact:** Edge-case numerical instabilities (retarget velocity spikes, degenerate polygons, extreme contrast/theme seeds) can slip past example-based assertions.
- **Fix:** Add `fast-check` property-based tests inside `pnpm test` covering spring settling/monotonicity, morph interpolation bounds, WCAG contrast invariants, and settings cascade resolution.

### F-06 Custom CSS lint error omits remediation; no unused-export checker (`knip`) (P1)

- **Evidence:** `tools/lint/css-checker.ts:283` reports literal design values as forbidden outside generated stylesheets without naming CSS custom properties or ADR-0003; no `knip` or unused-export check exists in `package.json`.
- **Impact:** Agents spend extra turns discovering the approved token convention; dead internal exports can silently accumulate as components scale.
- **Fix:** Update `tools/lint/css-checker.ts:283` to cite generated `var(--ui-m3e-*)` custom properties and ADR-0003, and wire `knip` into `pnpm lint`.

### F-07 No branded/newtype domain IDs and minimal switch exhaustiveness guards (P2)

- **Evidence:** Zero branded types (`__brand` / `unique symbol`) across `packages/`; only 2 `: never` sites in `packages/core/src/descriptions/{define.ts:11,parity.ts:96}`.
- **Impact:** As more component families are added, stringly-typed CSS token names, marker attributes, and state-machine variants become easier for agents to transpose.
- **Fix:** Introduce branded string types for critical domains (CSS custom property names and marker attributes) and enforce switch exhaustiveness with `satisfies never`.

### F-08 No blinded agent evals for `CLAUDE.md`, `guidelines.md` (187 lines), or `skills/SKILL.md` (P2)

- **Evidence:** `tools/docs/skill-install.test.ts` verifies file installation only; no task-outcome evals exist for prose instructions or consumer skills.
- **Impact:** Prose in `guidelines.md` (15.6 KB) and `skills/SKILL.md` can drift or waste tokens without objective proof that it improves agent accuracy.
- **Fix:** Add a repository-internal blinded prose evaluation harness under `tools/evals/` (respecting `product/out-of-scope/live-tool-server.md`), run on demand or when `CLAUDE.md`, `guidelines.md`, or `skills/` change, and scored deterministically by `pnpm typecheck`, `pnpm lint`, and `pnpm test`.

### F-09 No formal models for multi-step stateful components (Dialog, Menu, Navigation) (P2)

- **Evidence:** No TLA+, Lean, Z3, or executable state-machine model artifacts exist anywhere in the repository; stateful interaction invariants are checked only via Playwright E2E.
- **Impact:** Higher risk once Dialog, Menu, and Navigation promote to released with focus trapping, agent veto/approval, and async transitions.
- **Fix:** Add executable `fast-check` `fc.commands` / `fc.modelRun` state-machine model tests inside `pnpm test` proving Dialog, Menu, and Navigation invariants against reference models with no JVM or Nix runtime addition.

## Verification and CI evidence

| Command / Run | Environment | Result | Detail |
| :--- | :--- | :--- | :--- |
| `node tools/lint/check-css.ts` | Local box (Node v24.24.0, no `node_modules`) | PASS | CSS lint passed for 14 files (exit 0). |
| `node tools/intake/intake.ts check` | Local box (no Nix/devenv) | BLOCKED (env) | Exit 1: cannot locate `kotlinc` on `PATH`; requires devenv. |
| `node tools/release/check.ts` | Local box (unbuilt clone) | BLOCKED (env) | Exit 1: requires `packages/core/dist/descriptions/index.js` (`pnpm build` inside devenv). |
| GitHub Actions CI (`#49786195277`) | `ubuntu-latest` + devenv (2026-12-16 08:29 UTC-3) | FAIL | Passed `lint`, `format:check`, `typecheck`, `intake:check`, `build`, `site:build`, `test`, `size`; failed at `pnpm conformance`. |
| GitHub Actions Pages (`#49786195556`) | `ubuntu-latest` + devenv (2026-12-16 08:29 UTC-3) | PASS | Documentation site built and deployed cleanly for commit `4315daa`. |
| Upstream conformance watch (`#51082364409`) | Scheduled CI (2026-12-22 11:28 UTC-3) | FAIL (expected drift) | Caught upcoming breaking changes in `@ui-sdk/core` `0.1.0-beta.26` (`typecheck`) and Material `1.6.0-alpha03`. |

## Shift-Left hardening roadmap

1. **Stage 3 Evolution (`tech-spec/`):** Declare `tools/generators`, `tools/lint`, and `tools/evals`, record the `oxlint` and `tools/lint/check-boundaries.ts` rules, `knip` and `fast-check` in `stack.yaml`, branded types and `satisfies never`, and the on-demand `tools/evals/` harness.
2. **Wave 1 — `EPIC-U` (`kind: tooling`):** Implement F-02 through F-09 (move generators, ban `node:*` in browser packages, fix cross-package relative import + boundary lint, extract shared web fill scheduler + timer ban, teaching CSS errors + `knip`, branded types + `satisfies never`, `fast-check` property and `fc.commands` state-machine model tests, and `tools/evals/` harness).
3. **Wave 2 — `EPIC-V` (`kind: product`):** Eliminate F-01 (Menu activation screenshot flake) alongside absorbed conformance-flake follow-ups, produce the OD-11 minimal Chromium crash reproduction, independently review the OD-12 PR #15 threshold diff, and reconcile or retire stale `reference/reviews/first-tier-gap-summary.md` ahead of `EPIC-Q` and `EPIC-R`.
