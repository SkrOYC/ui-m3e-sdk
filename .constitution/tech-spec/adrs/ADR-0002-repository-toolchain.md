---
id: ADR-0002
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T1 and T11; measured by SPK-MEW-OD005" }
---
# ADR-0002 Repository toolchain

## Context

The owner ruled that the stack follows the open-source ecosystem, not a personal runtime preference (T1).

## Decision

- Node runs third-party tools. pnpm manages the workspace with one catalog. npm publishes.
- TypeScript 6, strict.
- `tsdown` with per-file output builds every package except the Svelte adapter, which `@sveltejs/package` builds.
- Stylesheets ship as written, with no transform.
- The library's server entries are smoke-tested on Node and on Bun.

## Alternatives considered

- **Opus design:** pnpm, plus a CSS transform. **Codex design:** npm workspaces, CSS copied as written. `SPK-MEW-OD005` found npm workspaces give teams identical manifests but let undeclared imports resolve.
- Bun for the repository: it can't publish with provenance (U5). Both designers rejected it.
- TypeScript 7: the Svelte packaging tool peers on `^6` (U6).

## Consequences

Assumed until observed:

- TypeScript 6, declarations emitted without the compiler (U13), no CSS transform, and the Bun smoke test are the designers' choices, not rulings.
- Publishing a pnpm-packed tarball with provenance works; nothing has been uploaded.
