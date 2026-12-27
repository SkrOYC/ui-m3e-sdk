# Tasks Evolution interview

The owner asked for a Tasks interview to judge the repository against the agent-readiness audit and to settle the Menu decisions that execution proposed. The owner chose a full pass over the whole Tasks surface, scoped to the audit hardening plus reconciling OD-06 and OD-10 through OD-12 alongside the active epics EPIC-Q through EPIC-T.

- Date and channel. December 27, 2026, in the owner chat. The request came from the phone, and the Phase A and Phase B answers came from the desktop.
- Target and mode. Tasks, Evolution.
- Basis. `4315daa` on `master` (clean tree), with `product/` v0.3.1, `architecture/` v0.0.7, `tech-spec/` v0.0.23, and `tasks/` v0.3.6.
- Audit source. The agent-readiness rubric at [SkrOYC gist aa9710e](https://gist.github.com/SkrOYC/aa9710e61029e633f1ab9376cd871e82), applied in [Agent-Readiness Audit: SkrOYC/ui-m3e-sdk](https://cursor.com/canvas/store-a42ad9f6-dfa1-4ef7-9c58-6427277078e3/bf0a8368-824b-4ade-ad21-a11883bf7f90), which scored the repository 7.5 / 10 at `4315daa` and listed findings F-01 through F-09.
- Calibration. Full pass: the whole Tasks surface, up to 4 parallel read-only reconnaissance assignments, and up to 3 spikes by agreement. No spike ran. `validate` passed with 0 errors and 0 warnings. `INFO-CAL` is 1.55 over 15 completed epics, with EPIC-A excluded. The next free epic IDs are U and V.
- Evidence. Read-only reconnaissance covered the failing hosted conformance gate, the Stage 3 boundary and the overlaps with active epics, the open and proposed decisions, and the outstanding obligations. [Prior Tasks rulings](2026-12-03-interview-tasks.md) · [Decision register](open-decisions.yaml) · [Critical path](../tasks/critical-path.md) · [Guidelines](../tech-spec/guidelines.md)

## Baseline findings

- The red CI gate (F-01). Hosted run `#49786195277` passed 2,216 conformance tests and failed only `[chromium] cases/menu/menu.test.ts:351` ("svelte activation preserves initially open Menu markup"), on the pixel diff at line 428, after 8.8 s against about 1.5 s for the other cases. An earlier `master` run (`#49712044663`) failed the React variant at the same line, so the failure behaves like a timing-sensitive screenshot flake.
- Stage 3 boundary. F-01, the `dialog.test.tsx:24` fix, extracting the `packages/web` timer helper, and the `css-checker.ts:283` message are code-only. Moving the 9 Node generators out of `packages/core/src/` (F-02), adding oxlint, boundary, or timer rules (F-02 through F-04), adding `fast-check` or `knip` (F-05, F-06), and adding prose evals or model tests (F-08, F-09) need a Stage 3 update to `guidelines.md` and `stack.yaml`, and they touch `pnpm-lock.yaml`. EPIC-Q may patch `guidelines.md` and `stack.yaml`, and EPIC-R and EPIC-T own `pnpm-lock.yaml`.
- Active plan. 44 points across 3 waves: Wave 1 (EPIC-Q 6 points, EPIC-S 25 points), Wave 2 (EPIC-R 8 points), Wave 3 (EPIC-T 5 points).
- Decisions. OD-06 is open and wired to `SPK-MEW-L002` and `MEW-Q001`. OD-10, OD-11, and OD-12 were `proposed` by EPIC-K at `d19c2b0`.
- Obligations. 38 obligation rows remain open. Three Menu placement obligations (`MEW-F005`, `EPIC-F#follow-up:20e8d8b8727f`, `EPIC-J#follow-up:8608ecf782eb`) still point at archived `MEW-K001`. Two follow-ups report the stale `reference/reviews/first-tier-gap-summary.md` (`EPIC-K#follow-up:31c453ad0972`, `EPIC-P#follow-up:f14bd4f01cd6`). Two conformance-flake follow-ups sit next to F-01: `EPIC-P#follow-up:2a8f24015962` (WebKit React Dialog touch gate) and `EPIC-K#follow-up:d1f5d3b5b9ec` (text-field density pictures and Firefox `web-fill` timeouts).

## Owner rulings

| ID | Ruling | Owner's reasoning | Planning consequence |
| :--- | :--- | :--- | :--- |
| N1 | Address the agent-readiness audit so the repository is solid and strict on linting, and adapt the active epics EPIC-Q through EPIC-T where necessary, so that no contradictions remain between the code and the constitution. | The audit is the main goal of this pass. | Every audit finding gets an owner, and the Stage 4 pass reconciles EPIC-Q through EPIC-T against the new rules and paths. |
| N2 | Sequence hardening first: a Stage 3 update plus the hardening epic ahead of EPIC-Q and EPIC-R. | The rules must exist before the active epics build against them. | Order: Stage 3 (`tech-spec/`) Evolution pass, then EPIC-U (`kind: tooling`), then EPIC-V (`kind: product`), all ahead of EPIC-Q and EPIC-R. Reconcile the dependencies and scopes of EPIC-Q through EPIC-T so `guidelines.md`, `stack.yaml`, `pnpm-lock.yaml`, and `reference/reviews/` stay collision-free. |
| N3 | Include every finding from P0 through P2 (F-01 through F-09) in the hardening wave now. | The owner wants the full audit addressed, including the heavier outer-loop items F-08 and F-09. | F-07 (branded types and exhaustiveness), F-08 (blinded prose evals), and F-09 (formal model) join F-01 through F-06 in scope. |
| N4 | Absorb the conformance-flake follow-ups alongside F-01 in the hardening work, and give every orphaned Menu and stale review obligation an explicit owner or resolution. | Flakes and unowned obligations weaken the same conformance gate. | EPIC-V takes F-01 with `EPIC-P#follow-up:2a8f24015962` and `EPIC-K#follow-up:d1f5d3b5b9ec`, and records an owner or resolution for the three `MEW-K001` Menu obligations and the two stale summary obligations. |
| N5 | Promote OD-10 to open and wait on the MEW-Q001 native Firefox and Safari results before ruling. | The native results for browsers without anchor positioning are the evidence the ruling needs. | OD-10 is `open`, waiting on MEW-Q001. |
| N6 | Promote OD-11 to open, and require the Chromium bug reproduction and an owner ruling before Release. | The `position-try` reset trades away the reduced-motion flip fallback, and no minimal reproduction exists yet. | OD-11 is `open`. EPIC-V schedules the minimal Chromium reproduction, and the ruling is due before EPIC-R. |
| N7 | Promote OD-12 to open and schedule an independent review ticket for the PR #15 threshold diff. | The threshold variant was measured but never independently reviewed. | OD-12 is `open`. EPIC-V schedules the independent review, ahead of the owner ruling and EPIC-R. |
| N8 | OD-06 stays open, wired to `SPK-MEW-L002` and `MEW-Q001`, per M9. | Nothing in this pass changes the browser-coverage question. | No register change for OD-06. |
| N9 | Enforce boundary and footgun lints (F-02 through F-04) with oxlint rules plus a zero-dependency `tools/lint/` script, without `dependency-cruiser`. | This matches the existing `tools/lint/check-css.ts` pattern, keeps `pnpm-lock.yaml` lean, and allows custom error messages. | Stage 3 records the rules and the script. EPIC-U implements them. |
| N10 | Cover F-09 with `fast-check` state-machine model tests (`fc.commands`) in TypeScript, inside `pnpm test`. | TLA+/TLC would add a JVM and Nix toolchain weight for a TypeScript SDK. Model-based tests prove the Dialog, Menu, and Navigation invariants with no new runtime. | No `devenv.nix` runtime addition for F-09. |
| N11 | Blinded prose evals (F-08): the owner did not answer the cadence question, so the recommended default applies. | The harness must stay repository-internal tooling and respect `product/out-of-scope/live-tool-server.md`. | A repository-internal `tools/evals/` harness, run on demand or when `CLAUDE.md`, `guidelines.md`, or `skills/` change, and scored deterministically by `typecheck`, `lint`, and `test`. It is not a mandatory live-LLM gate on every pull request. |
| N12 | Slice the work into 2 epics: EPIC-U and EPIC-V, ahead of EPIC-Q and EPIC-R. | Stage 4 keeps tooling epics free of product behavior, so static and test hardening stays apart from conformance reliability and Menu closures. | See the epic split below. |

## Epic split

- **EPIC-U** (`kind: tooling`), all tooling, static, property, model, and eval hardening:
  - F-02: move the 9 Node generators out of `packages/core/src/` and ban `node:*` imports in browser-shipped source.
  - F-03: fix the cross-package relative import at `packages/react/src/dialog/dialog.test.tsx:24` and add the boundary lint.
  - F-04: extract the repeated fill-scheduler timer into `packages/web/src/internal/` and add the timer ban.
  - F-05: `fast-check` property tests.
  - F-06: a teaching error at `tools/lint/css-checker.ts:283`, and `knip` in `pnpm lint`.
  - F-07: branded token and marker types, and `satisfies never` exhaustiveness.
  - F-08: the `tools/evals/` prose eval harness (N11).
  - F-09: `fast-check` `fc.commands` state-machine models (N10).
- **EPIC-V** (`kind: product`), conformance reliability and Menu closures:
  - F-01: the Menu screenshot flake in `conformance/cases/menu/menu.test.ts`.
  - `EPIC-P#follow-up:2a8f24015962`: the WebKit React Dialog touch flake.
  - `EPIC-K#follow-up:d1f5d3b5b9ec`: the text-field density pictures and Firefox `web-fill` timeouts.
  - OD-11: the minimal Chromium reproduction.
  - OD-12: the independent review of the PR #15 threshold diff.
  - Explicit ownership or resolution of the three orphaned `MEW-K001` Menu obligations (`MEW-F005`, `EPIC-F#follow-up:20e8d8b8727f`, `EPIC-J#follow-up:8608ecf782eb`) and of the stale `reference/reviews/first-tier-gap-summary.md` obligations (`EPIC-K#follow-up:31c453ad0972`, `EPIC-P#follow-up:f14bd4f01cd6`).

## Decision register

| Entry | Before | After | Waiting on | Blocks |
| :--- | :--- | :--- | :--- | :--- |
| OD-06 | open | open (unchanged, M9) | `SPK-MEW-L002` successor measurement in MEW-Q001 | ADR-0008, ADR-0009 |
| OD-10 | proposed | open (N5) | MEW-Q001 native Firefox 127 to 146 and Safari 17.6 to 18.x results, reviewed by the owner before ruling | MEW-K001, MEW-Q001 |
| OD-11 | proposed | open (N6) | A minimal Chromium reproduction (scheduled in EPIC-V) and the owner ruling, both before the Release in EPIC-R | MEW-K001, EPIC-R |
| OD-12 | proposed | open (N7) | An independent review of the PR #15 threshold diff, scheduled as an EPIC-V ticket, before the owner ruling and the Release in EPIC-R | MEW-K001, EPIC-R |

For OD-10 through OD-12, `asked` now records this interview (`2026-12-27`, `reports/2026-12-27-interview-tasks.md`), and `proposed_by: EPIC-K @ d19c2b0` is kept. No entry was deleted or closed, and every interim assumption stays applied until its ruling.

## Carried-forward preferences

- From [the December 3 Tasks interview](2026-12-03-interview-tasks.md): M1 (plan through the first real Release and the next Material tranche), M2 (B9 measurements as reference numbers, with repeatable First Tier measurements), M3 (FAB, Button Group, Checkbox, Lists, and Progress Indicator in the next tranche), M5 (every older foundations follow-up gets a supported disposition), M6 (full applicable Material 3 Expressive coverage is the definition of done for every Component Family), and M9 (browser verification on GitHub Actions, with OD-06 open).
- From [guidelines](../tech-spec/guidelines.md): local checks run in devenv, GitHub Actions runs CI, and a Release is built and published only from GitHub Actions. Workflows pin each action by commit SHA. Comments are rare. There is no coverage quota and no test per ticket.

## Planning handoff

1. Run the Stage 3 Evolution pass first. Record the oxlint and `tools/lint/` boundary and footgun rules, the generator location outside `packages/core/src/`, the `fast-check` and `knip` additions in `stack.yaml`, the `tools/evals/` harness and its cadence, and the model-test approach, so EPIC-U and the active epics build against one rule set.
2. Run the Stage 4 Evolution pass. Plan EPIC-U (`kind: tooling`) and EPIC-V (`kind: product`) ahead of EPIC-Q and EPIC-R. Update the dependencies and scopes of EPIC-Q through EPIC-T so that ownership of `guidelines.md`, `stack.yaml`, `pnpm-lock.yaml`, and `reference/reviews/` stays disjoint across waves.
3. Give each absorbed flake and each orphaned obligation an explicit successor or an `obligation_resolutions` entry, continuing existing `replaces` chains through their current terminal ticket. [Outstanding obligations](../tasks/critical-path.md#outstanding-obligations)
4. Schedule the OD-11 minimal Chromium reproduction and the OD-12 independent review inside EPIC-V, and keep both rulings due before EPIC-R. Keep OD-10 waiting on MEW-Q001 and OD-06 open under M9.

## Evidence still needed

- MEW-Q001 native Firefox and Safari results for OD-06 and OD-10.
- The minimal Chromium reproduction for OD-11, and the independent review of the PR #15 threshold diff for OD-12.
- The cause of the Menu screenshot flake at `menu.test.ts:428`, to be measured in EPIC-V.

## Sources checked

- The agent-readiness rubric and the Canvas audit report named above, checked on December 27, 2026.
- Hosted conformance runs `#49786195277` and `#49712044663`, as read during reconnaissance.
- The repository at `4315daa`: the 9 Node generator scripts under `packages/core/src/` that import `node:*`, `packages/react/src/dialog/dialog.test.tsx:24`, the repeated `setTimeout` fill schedulers in `packages/web/src/`, `tools/lint/check-css.ts`, and the `lint` script, which runs `oxlint` and `node tools/lint/check-css.ts`.
- [Live tool server out of scope](../product/out-of-scope/live-tool-server.md), which keeps Coding Assistant support to what ships in each package.

## Authority and stop boundary

The owner requested a Tasks interview, chose the full pass, and settled the Phase A and Phase B rulings in chat. The interview writes this record and the live decision register, and it changes no stage directory. The receiving roles are the Stage 3 planner in Evolution mode, then the Stage 4 planner in Evolution mode. The next gate is explicit owner authorization to execute the Stage 3 and Stage 4 constitution updates. The interview is complete and stops at this handoff.

## Compact handoff

- Role. Stage 3 planner (`specifying-technical-implementation`), then Stage 4 planner (`planning-engineering-execution`).
- Target and mode. Stage 3 Evolution pass, then Stage 4 Tasks Evolution pass.
- Effective authority. The owner's rulings N1 through N12 in this record, given in chat on December 27, 2026.
- Settled rulings. N1 through N12, the epic split, and the register dispositions above. Preferences: M1 through M3, M5, M6, and M9, plus the guidelines preferences.
- Communication channel. Owner chat.
- Current unit. Interview complete. No stage pass has started.
- Next gate. Explicit owner authorization to execute the Stage 3 and Stage 4 constitution updates.
- Stop boundary. Interview complete, awaiting explicit owner authorization to execute Stage 3 and Stage 4 constitution updates.
- Artifacts. `reports/2026-12-27-interview-tasks.md`, `reports/open-decisions.yaml`.
