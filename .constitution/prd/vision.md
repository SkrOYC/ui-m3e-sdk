# Vision

## Executive summary

This product is an independent, open-source implementation of Material 3 Expressive, Google's 2025 revision of Material Design, as a component library for the web. It is built on a Foundation Library that supplies accessible behavior without appearance, and it adds everything that makes an interface Material: Color Roles and Theme generation, the type scale, shape and shape change, spring motion, elevation, and the components the Foundation Library does not have.

It exists for teams that run several applications in different frameworks and want one design language across all of them. The same component has the same name, the same options and the same behavior in every Launch Framework, and a component is not released until that holds. No Material 3 Expressive library offers this today: the existing ones target one rendering approach or one framework first.

Two further properties set it apart. Every component can be found, read and operated by an Operating Agent acting for a person, as a condition of release, not as an afterthought. And a Coding Assistant building screens with the library reads documentation that ships inside the installed release, so the code it writes matches the version in use.

"Full" means every current Component Family in the Material Reference, delivered in Tiers and tracked in a public Status Table. Components the reference has superseded are not built. Components the Foundation Library offers beyond the reference are given a Theme-derived look and labelled as Extensions.

## Positioning

- **Against Google's own web library:** it is in maintenance mode with no Expressive work planned (checked 2026-11-28).
- **Against the two community Material 3 Expressive libraries for the web:** one is custom elements with wrappers for a single framework; the other is browser-only and leads with one framework. Neither promises agent operability or identical native components across frameworks.
- **What is deliberately not claimed:** stability before 1.0, superiority in speed or size (no numbers exist yet), or any affiliation with Google.

## Release rule

Releases before 1.0 are previews: they may break application code or change appearance, always with a written note on how to adapt. A 1.0 is not declared before the Foundation Library is itself stable. Each release names the one Foundation Library version and the dated Material Reference it was verified against.

## Fidelity rule

Numeric values come from a pinned numeric source and are generated, not typed. Behavior, anatomy and usage come from the design specification as read on a recorded date. Where the two cannot be matched on the web, or where matching would fail the accessibility requirement, accessibility wins and the difference is published as a Deviation. A person reviews each component's appearance and motion against the reference, and pictures are kept so later changes are caught. Per-requirement evidence files are not kept.

## Naming and license

The product and package names contain no Google mark. The actual name is undecided (OD-01); this repository's name is a working title only. The library is published under the Apache License 2.0, the same terms as the sources it draws values and algorithms from.

## Appendix: Operator preferences

These are the owner's technical preferences and the facts gathered during the interview. They bind nothing in the requirements above and are input for Stages 2 and 3.

- **Foundation Library:** ui-sdk (`@ui-sdk/core` and its framework packages), `0.1.0-beta.17` at the time of the interview, Apache-2.0, from the `vercel-labs/ui` repository. Chosen for its multi-framework model and its agent bridge. The owner ruled full dependence with no insulating layer.
- **Launch Frameworks:** Svelte (where each component is built and verified first), React, and web components. Vue and Solid may be promoted later.
- **Numeric reference:** Jetpack Compose Material3 `1.5.0` (stable 2026-11-18), pinned to a commit of the androidx repository; its generated token files, `MaterialShapes` and the androidx `graphics-shapes` source. No `1.5.0` git tag was found, so the commit must be taken from the release notes' commit range.
- **Color reference:** `@material/material-color-utilities` `0.4.0` (covers the 2025 color specification; the 2026 one is unreleased).
- **Behavior reference:** m3.material.io, read with a rendering fetch on a recorded date. It cannot be pinned and its token tables did not come through.
- **Icons:** Material Symbols, loaded so that only named icons are delivered.
- **Typeface the reference uses:** Google Sans Flex, to be recommended in documentation, not shipped.
- **Browser line:** the "Baseline Widely available" set; newer features only as enhancement.
- **Tooling preferences from the owner's global instructions:** Bun over other package managers and runtimes, devenv for the environment, ESM only.
- **Related project:** the owner's `m3e-gpui` repository is background reading only; nothing is shared with it by ruling.
