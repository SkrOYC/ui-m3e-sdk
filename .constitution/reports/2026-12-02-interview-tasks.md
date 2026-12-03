# Interview record: Tasks

- **Date:** 2026-12-02
- **Target:** Tasks (Stage 4), Evolution. Basis: `83313d9` on `master`, with `prd/` v0.3.0, `architecture/` v0.0.5, `tech-spec/` v0.0.13, and `tasks/` v0.1.0.
- **Channel and format:** chat, with options and reasoning on every question. Quick pass: one read-only reconnaissance agent (Sonnet), a ceiling of one spike (none run), and questions limited to expensive-to-reverse decisions.
- **Scope agreed:** the path to First Tier promotion. K1's horizon stands: later Component Families wait for B9 measurements.

## Rulings

"Departure" marks where the owner didn't take the recommendation.

| # | Question | Ruling | Note |
| :--- | :--- | :--- | :--- |
| L1 | When the first real npm Release happens | Only after First Tier promotion. No real publish while every family is at `preview`. | Departure. Recommended was a preview Release first. The fidelity work is the critical path. The release pipeline is a side lane that must be proven, with the throwaway provenance stub, Pages, and the cloud run, by the time of promotion. |
| L2 | How family reviews turn into repairs | All nine family reviews run first. One Stage 4 pass then plans every repair. | Departure. Recommended was a repair epic seeded now with the confirmed gaps. No repair epic is written in this pass. The confirmed Menu, rail, and motion gaps enter their family records as known inputs. The typeface wording conflict (audit H-01) is recorded by every review and goes to the owner and Stage 1 as a question in the gap summary. |
| L3 | Shape of the planned work | A small tooling epic lands the motion helper. Then two concurrent epics: the release pipeline (MEW-H001 to MEW-H003) and the reviews, one ticket per family, run one after another under R2 with Menu and Adaptive Navigation first, ending in a gap summary for the repair pass. MEW-H004 is deferred to the post-review pass. | Recommended. The readiness package marks families ready for promotion, which now follows repairs that aren't planned yet. |
| L4 | Owner-only prerequisites | The `ui-m3e-sdk` npm organization exists (owner's screenshot in chat on 2026-12-02). npm trusted publishing, GitHub Pages, and a cloud browser account don't exist yet. | Each missing prerequisite stays a stop condition that escalates to the owner. |
| L5 | OD-06 | Stays open with spike closure. Stage 4 plans the spike as a ticket ahead of MEW-H003's live run, held on the owner's cloud browser account. The runner scaffold doesn't wait for it. | Framework default. No account exists, so the spike couldn't run in this session. The register's spike id changes from `SPK-MEW-OD006` to the ticket-owned `SPK-MEW-H007`. |
| L6 | The twelve unowned outstanding obligations | Accept the triage below. | Recommended. |
| L7 | Continuation | Write this record and the register, run Stage 4, commit on `master` as constitution-only commits, and stop. | Recommended. |

### L6 triage

| Source | Obligation | Disposition |
| :--- | :--- | :--- |
| `EPIC-A#follow-up:10934f29fd0d` | SHA-pin GitHub Actions and add a concurrency group | MEW-H002 takes it over, since it adds a workflow with `id-token: write`. |
| `EPIC-A#follow-up:6e21d4067816` | Remove the `minimumReleaseAgeExclude` entries | MEW-H001 takes it over, with `pnpm-workspace.yaml` in its scope. |
| `EPIC-F#follow-up:a1582630f99f` | Check Loading Indicator region motion in the cloud Firefox run where CSS `@scope` is unavailable | MEW-H003 takes it over. |
| `MEW-F005`, `EPIC-F#follow-up:20e8d8b8727f` | Script-blocked initially open Menu at the viewport edge | The Menu review takes over the verification and records the case as a gap. The repair pass decides between a fix and a published Deviation, and Stage 3 records the outcome in ADR-0006. |
| `EPIC-B#follow-up:ac652673d8ee` | Logical corner sub-tokens in component stylesheets | Every family review checks it, because no lint rule enforces it. The gap summary collects the findings. |
| `EPIC-B#follow-up:135ca1e44139` | OD-07 final ruling | Retired under R3 in `reports/2026-12-02-interview-realign.md`, recorded in the helper epic's closeout. |
| `EPIC-B#follow-up:03a387759af4`, `b068361f6da7`, `4e352497d6ce`, `496f8b417eb8`, `958f26eff580` | Contrast diagnostics, the `applyTheme` and `applyRegionSettings` boundary, contrast-only descendant behavior, `sideEffects` metadata, host-neutral shape provenance | Stay visibly outstanding with no owner. The post-review Stage 4 pass rules on each with the repair plan. |

## Findings

Reconnaissance at `83313d9`. The interviewer checked repository visibility and the `private` flags directly; the rest is the agent's report.

- The repository `SkrOYC/ui-m3e-sdk` is public, which removes K10's reason for holding OD-06.
- The four audit gaps are confirmed in source. Menu item labels fall back to `label-large` where the pinned segmented-menu token selects `body-large`, and the description has no standard or vibrant configuration (`packages/core/css/components/menu.css:154`, `packages/core/src/descriptions/menu/description.ts`). The rail reads `baseline-item` tokens and has no user-driven collapse or expand (`packages/core/src/descriptions/navigation/responsive.css`, `packages/core/src/behaviors/navigation/navigation.ts:84`). Menu and Dialog opacity transitions use a duration and easing pair (`menu.css:92`, `dialog.css:47`, `dialog.css:102`). The reference typeface wording conflicts between `prd/vision.md:32` and `site/src/content/docs/how-to/theming.md:36`.
- Nothing addresses the MEW-F005 observation since its deferral. No anchor-positioning code exists, the script-blocked gate uses the default case and not `case=edge` (`conformance/cases/menu/release-gates.test.ts:167`), and ADR-0006 has no text on placement.
- No release plumbing exists. There is no `.changeset` directory, CI is one job on floating action tags without a concurrency group, `"private": true` is set in nine manifests, and all nine descriptions are at `preview`. No ticket removes the `private` flags; that belongs to the post-review pass that plans the first Release (L1).
- The in-page checks in `packages/testing/src` are driver-agnostic, and the conformance harness around them is bound to Playwright (`conformance/cases/navigation/gates.ts:19`). MEW-H003 builds a new harness around the same page functions.
- No `minimumReleaseAge` value is set in `pnpm-workspace.yaml` or an `.npmrc`, so the cooldown behind the EPIC-A exclusions is pnpm's default and MEW-H001 has to establish it.
- The agent couldn't confirm a fallback for Loading Indicator motion overrides without `@scope` (`packages/core/css/components/loading-indicator.css:108`). MEW-H003's Firefox run checks it.
- The Stage 3 alignment pass for wave G hasn't run. `reports/2026-12-02-reconciliation-3.yaml` routes nine code decisions to it.
- Calibration: `validate` reports actual over estimated diff lines of 2.62 across seven completed epics.

## Pinned sources

Checked 2026-12-02.

| Id | Source | Version | Supports |
| :--- | :--- | :--- | :--- |
| W1 | https://docs.npmjs.com/trusted-publishers | Last edited 2026-10-06 | Trusted publishing needs npm 11.5.1 or later and Node 22.14.0 or later, and `id-token: write`. It is configured per package from the package's settings, with up to ten publishers each. A new configuration must complete its first successful publish within 2 days. Provenance is generated automatically only for a public package from a public repository. The page doesn't say whether the first publish can create the package, so that stays an assumption on MEW-H002's stub probe. |
| W2 | https://www.browserstack.com/open-source | 2026-12-02 | The open-source program asks for an account and a project URL and covers Live, Automate, and Percy. The page states no approval wait and no license requirement. V1 to V3 in `reports/2026-11-30-interview-tasks.md` still hold for browser coverage. |

## Authorization and stop boundary

- **Authorized:** write this record and the register update, run the Stage 4 Evolution pass (EPIC-I helper, EPIC-H pipeline, EPIC-J reviews, deferred MEW-H004), run `render` and `validate`, and commit on `master` as constitution-only commits.
- **Stop:** after the commits. Don't push, and don't start execution.
- **Later authorization:** after the commits, the owner asked in chat on 2026-12-02 for a new branch, a pull request, and the review loop. The three commits were pushed on `docs/plan-first-tier-promotion-lanes` and opened as pull request 9. Execution still hasn't started, and merging isn't authorized by this record.
- **Routed to Stage 3:** the owner of `pnpm review:motion` in `guidelines.md` moves from MEW-H005 to MEW-I001 as a patch, because the validator requires an active owner. The wave G alignment pass and the ADR-0006 placement record remain Stage 3's work.
