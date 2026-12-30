---
id: ADR-0009
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T4, T8, and T14; A2, A31, and A36 in reports/2026-11-28-interview-product.md; K8 in reports/2026-11-30-interview-tasks.md" }
---
# ADR-0009 Releases and compatibility

## Context

Preview Releases can break, always with an adaptation note (A36). Each names one verified Foundation Library version (A31).

## Decision

- All packages share one version, managed with Changesets.
- Before 1.0, a minor version carries breaking changes, appearance changes, another verified Foundation Library version, or another Material Reference. A patch carries fixes with no visible change.
- Pack with `pnpm pack`, then `npm publish <tarball>` through trusted publishing. Never pack or publish with npm inside a package directory (`SPK-MEW-OD005`).
- GitHub Actions workflows:
  - The [CI workflow](../../../.github/workflows/ci.yml) runs one job on pull requests matching its path filters. Manual dispatch runs the same checks plus both Playwright conformance suites. Dispatch [native browser verification](../../../.github/workflows/browser-verification.yml) separately.
  - one builds, packs, and publishes a Release with provenance after the required browser verification passes. The first real Release also waits for First Tier promotion;
  - The [Pages workflow](../../../.github/workflows/pages.yml) deploys the documentation site to GitHub Pages (github.io) on pushes to `master` matching its path filters or by manual dispatch on the default branch. Cloudflare remains a future option (K8, amending T8).
  - one runs the gates on a schedule against newer upstream versions and opens an issue without adopting them.

## Alternatives considered

- **Opus and Codex designs** converged on Changesets and trusted publishing. Opus added the scheduled upstream run, which is adopted because CAP-074 needs early warning.
- Notes generated from commits: they can't carry adaptation notes.

## Consequences

The throwaway pnpm-packed npm probe published with provenance, and GitHub Pages deployed. The real SDK packages still need their publishing setup and a Release that passes the approved gates. Keep browser and promotion evidence bound to the Release revision and verified pins. [Hosted closeout evidence](../../tasks/completed/EPIC-H-release-readiness.yaml#L210)

[EPIC-Q](../../reports/2026-12-29-reconciliation.yaml) leaves all nine families in preview. The [desktop results](../../evidence/MEW-Q001/observations.md) apply to the tested revisions. Recompute the supported versions for the candidate, resolve OD-06 and OD-10 through OD-12 and verify complete behavior and picture coverage, including older Safari and mobile devices. Promotion still requires [full applicable coverage](../../../reference/readiness/coverage.md), human keyboard and screen-reader results and owner approval of appearance and motion. The preview checks leave package versions and the stub workflow unchanged. Publishing requires separate authorization.
