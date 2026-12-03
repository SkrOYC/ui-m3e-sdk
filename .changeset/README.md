# Changesets

Run `pnpm exec changeset` to record a change that will ship. The versioned workspace packages receive the same version. The documentation site has its own deployment and no package version.

Use a patch for fixes with no visible change. Before 1.0, use a minor bump for breaking changes, appearance changes, or a new verified Foundation Library or Material Reference. Include an `Adaptation:` paragraph in each minor Changeset describing what changed and what users should do. Use `pnpm release:check` to validate the release rules before running `pnpm exec changeset version`. GitHub Actions handles publication.

When adopting a new pin, update `tools/release/verified-pins.json` with the exact Foundation Library version, the dated Material Reference and generated source checksum, and the passing CI run for the pair.
