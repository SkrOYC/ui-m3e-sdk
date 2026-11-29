---
id: ADR-0002
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T1, T11; SPK-MEW-OD005" }
---
# ADR-0002 Repository toolchain

## Context

The owner ruled that the stack follows the open-source ecosystem, not a personal runtime preference (T1).

## Decision

- Node runs third-party tools. pnpm manages the workspace with one catalog. npm publishes.
- TypeScript 6, strict, with `isolatedDeclarations`.
- `tsdown` with per-file output builds every package except the Svelte adapter, which `@sveltejs/package` builds so that Svelte source ships with declarations.
- Stylesheets ship as written, with no transform; the supported browsers need none.
- The library's server entries are smoke-tested on Node and on one other standards-based runtime.

## Alternatives considered

- **Opus design:** pnpm, plus Lightning CSS. **Codex design:** npm workspaces, CSS copied as written. `SPK-MEW-OD005` found npm workspaces give teams identical manifests but let undeclared imports resolve.
- Bun for the repository: it can't publish with provenance, and the release tool doesn't rewrite its internal references. Both designers rejected it.
- TypeScript 7: the Svelte packaging tool doesn't accept it yet.

## Consequences

Assumed until observed: a Release uses two package managers, and publishing a pnpm-packed tarball with provenance works; nothing has been uploaded.
