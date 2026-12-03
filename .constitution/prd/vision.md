# Vision

## Executive summary

`ui-m3e-sdk` is a web component library and an independent implementation of Material 3 Expressive, Google's 2025 revision of Material Design. The project has no affiliation with Google. It's built on a Foundation Library that supplies accessible behavior without appearance. The library adds what makes an interface Material: Color Roles and Theme generation, the Type Scale, shape and shape change, spring motion, elevation, and the components the Foundation Library lacks.

It exists for teams that run several applications in different frameworks and want one design language across them. Two more properties set it apart: an Operating Agent can operate every component, as a condition of release, and a Coding Assistant reads documentation that ships inside the installed Release.

## Positioning

- **Google's own web library** is in maintenance mode with no Expressive work planned (checked 2026-11-28).
- **Two community Material 3 Expressive libraries** exist for the web. One wraps its components for a single framework; the other is browser-only and leads with one framework. Neither promises agent operability or identical components across frameworks.

## Rules no data file holds

- **Priorities.** P0 means the product fails its purpose without it. P1 means expected, and it can trail P0. P2 means nice to have, and it never blocks a Release.
- **Stability.** A 1.0 Release waits until the Foundation Library is stable.
- **Agent label.** The means of connecting an Operating Agent is labeled preview while the Foundation Library calls it experimental.
- **Naming.** The project and repository are named `ui-m3e-sdk`, and its packages use the `@ui-m3e-sdk` scope (OD-01). Product and package names contain neither "Material" nor "Google", and every public description identifies the library as an independent implementation with no affiliation with Google.
- **License.** [Apache License 2.0](../../LICENSE). The core package includes [third-party notices](../../packages/core/NOTICE).

## Appendix: Operator preferences

These are the owner's technical preferences and the facts the interview gathered, as input for Stages 2 and 3. They bind nothing except the Foundation Library and Launch Framework entries, which rulings A5 and A33 fixed.

- **Foundation Library:** ui-sdk (`@ui-sdk/core` and its framework packages), `0.1.0-beta.17` at the interview, Apache-2.0, from the `vercel-labs/ui` repository.
- **Launch Frameworks:** Svelte (where each component is built and verified first), React, and web components. Vue, Solid, and Angular might be promoted later.
- **Numeric reference.** Jetpack Compose Material3 `1.5.0` (stable 2026-11-18) supplies the generated tokens and `MaterialShapes` at the AndroidX commit identified in the release notes. The release's published `androidx.graphics:graphics-shapes:1.0.1` sources supply the shape and morph reference (OD-07).
- **Color reference:** `@material/material-color-utilities` `0.4.0`, which covers the 2025 color specification.
- **Visual reference.** Use [m3.material.io](https://m3.material.io/) to identify the current visual treatments, including appearance, anatomy, interaction states, and motion. Record the date and official example used for each Component Family.
- **Icons:** Material Symbols as a per-application subset of the variable font, addressed by code point (T13, `SPK-MEW-OD004`).
- **Reference typefaces.** Attribute a face where the Material Reference identifies it. Verify the Expressive Type Scale and distinguish the reference face from fixture fonts and the SDK's device-font default (M10).
- **Browser line:** the "Baseline Widely available" set; newer features only as enhancement.
- **Tooling:** chosen from the open-source ecosystem's point of view (T1): Node, pnpm, devenv, and ESM only. The owner's personal Bun preference doesn't apply here.
- **Self-containment.** Reduce external package reliance over time where the SDK can preserve fidelity and compatibility with its own code, platform capabilities, or local generation.
