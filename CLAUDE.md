# ui-m3e-sdk — Agent Instructions

Instructions for any coding assistant working in this repository. The canonical guidelines live in [`.constitution/tech-spec/guidelines.md`](.constitution/tech-spec/guidelines.md): read it before changing code. Its frontmatter lists every verification command and the repository layout; its body holds the development model, coding standards, and what each check covers. When this file and the guidelines disagree, the guidelines win.

## Ground rules

- Use Material 3 Expressive as the appearance target. Use m3.material.io as the authority for visuals and the pinned references for numeric tokens.
- ESM only, TypeScript in strict mode. Code that ships to a browser or a server imports nothing from `node:`.
- Comments are rare: a browser quirk, an accessibility rule, or a trade-off, in one or two lines.
- No literal design value appears in a stylesheet outside generated files; the selector rules live in ADR-0003 under `.constitution/tech-spec/adrs/`.
- Tests assert behavior through public surfaces. No coverage quota and no test per ticket.
- Lint and format run through `pnpm lint` (oxlint) and `pnpm format:check` (oxfmt). Never invoke the `ultracite` CLI directly.
- Never guess a tool's configuration: check its public reference, and verify nixpkgs names with `devenv search` before adding them to `devenv.nix`.
- A Release is built and published only from GitHub Actions. A Component Family's status changes to released only in a commit that names the passing run and the owner's approval of appearance and motion.

## Constitution layout

Framework v0.1.0 / constitution schema v2 renamed Stage 1 from `prd` to `product`. Current operational references use `.constitution/product/`. Historical evidence, completed-epic narratives, interview contents, commit messages, and git history may still mention `prd`; do not rewrite those historical records. A live machine-readable `prd` reference on a current branch indicates an incomplete layout migration.

## Environment

The toolchain is [devenv](https://devenv.sh) and loads automatically through direnv (`.envrc`). When the environment isn't loaded — non-interactive shells, scripts, CI, subagents — prefix commands with `direnv exec . <command>` (or `devenv shell -- <command>`).

- Add dependencies to `devenv.nix`, never install tools ad hoc. Never edit `devenv.lock` by hand; run `devenv update`.
- Before presenting a change, run the checks that cover the affected areas. For prose-only edits, review the diff and run `git diff --check`. See the guidelines for choosing checks for other changes.

## Commits

A type prefix (feat, fix, docs, chore, refactor, test) and an imperative subject, then a full body that explains what changed and why. No tool attribution. Prose isn't hard-wrapped.
