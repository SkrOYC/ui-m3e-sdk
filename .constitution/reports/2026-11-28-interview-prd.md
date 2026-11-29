# Interview record: PRD

- **Date:** 2026-11-28
- **Target:** PRD (Stage 1), Greenfield. No `.constitution/` and no code existed.
- **Channel:** interactive session in the repository, on branch `chore/init-constitution`.
- **Format:** the owner asked for every question to carry options with reasoning and a recommendation. "Recommended" below marks where the owner took the interviewer's recommendation; departures are called out.

## Calibration

| Item | Ruling |
| :--- | :--- |
| Depth | Full sweep. |
| Reconnaissance | Two inventories (the Foundation Library's shipped contents; the official Material 3 Expressive set). The owner added their `m3e-gpui` repository as a source of insight, surveyed read-only. |
| Spikes | Up to 3, each agreed before it runs. None was run in this interview. |
| Continuation | After each interview, write that stage's files, commit on this branch, then stop for the owner's review before the next stage's interview. |

Complexity estimate stated to the owner: medium-large despite an empty repository (five actors, roughly 40 components plus foundation systems, two moving external dependencies; no stored data, small security surface).

## Context settled before the interview

From the conversation that led to it:

- The owner's two reasons for building on ui-sdk: its modern capabilities, the agent bridge above all, and a route to supporting more than one framework, Svelte especially.
- The interviewer's earlier caution, which the owner heard and proceeded past: ui-sdk supplies behavior only, so the Material half (motion, shape, color, the Material-only components) is all new work; ui-sdk is a days-old beta; two community Material 3 Expressive web libraries already exist.

## Phase A rulings (elicitation)

| # | Question | Ruling | Note |
| :--- | :--- | :--- | :--- |
| A1 | Primary actor | Multi-framework team | Departure. Recommended was the Svelte application developer. The owner gave no reason. Consequence: Parity across frameworks is the top design rule. |
| A2 | Public ambition | Public preview releases, 1.0 only when ui-sdk is stable | Recommended. |
| A3 | Relation to `m3e-gpui` | Fully independent | Departure. Recommended was a sister project sharing the dated baseline and vectors. The owner gave no reason. Consequence: this product establishes its own Material Reference. |
| A4 | Svelte's role | Proving ground with equal status: a component is released only when it works in every Launch Framework; each is built and verified in Svelte first | Recommended. Asked because A1 seemed to conflict with the owner's stated interest in Svelte. |
| A5 | Launch Frameworks | Svelte, React, web components | Recommended. Vue and Solid may be promoted later. |
| A6 | Human secondary actors | Person using the application; brand themer | Fidelity reviewer and outside contributor not selected. |
| A7 | Non-human actors | Agent operating the application; coding assistant building interfaces | Browser/device and ui-sdk-as-upstream not selected; they become constraints. |
| A8 | Meaning of "full" | Every current Component Family in the reference, superseded ones excluded, delivered in Tiers with a public status table | Recommended. |
| A9 | ui-sdk components outside the Material spec | Themed and labeled as Extensions, lower Tier, no fidelity claim | Recommended. |
| A10 | What a developer writes | Ready-made components with named options, identical across frameworks, Parts reachable underneath | Recommended. Rejected: styled parts only, ready-made only, and copy-in source files. |
| A11 | Adoption into existing applications | One component at a time; nothing leaks onto elements the library does not own; pay only for what is used | Recommended. |
| A12 | Server rendering | Required from the first preview | Recommended. |
| A13 | Direction and locale | Right-to-left mirroring and locale-aware components from the start | Recommended. |
| A14 | Color input | Source Colors or explicit Color Role values, any subset overridable | Recommended. |
| A15 | Theme timing | Prepared ahead, switchable live; a Theme created while running may also be applied | Recommended. |
| A16 | Theme depth | System level and component level | Recommended. |
| A17 | Inaccessible custom Themes | Check and warn, never silently change | Recommended. Rejected: automatic correction, no guardrails, and refusing invalid Themes. |
| A18 | Agent promise | Release requirement per component, in every Launch Framework | Recommended. |
| A19 | Experimental agent bridge | Promise the outcome, label the mechanism preview | Recommended. |
| A20 | Coding assistant deliverables | Documentation inside each package for exactly that release, plus an installable skill | Recommended. Rejected: adding a live tool server, and website documentation only. |
| A21 | Accessibility bar | WCAG 2.2 level AA, plus Material's rule where it asks for more | Recommended. |
| A22 | Reduced motion | Honored automatically; application may override either way | Recommended. |
| A23 | Density | Spec sizes by default, opt-in named compact levels; touch area preserved where touch is possible | Recommended. |
| A24 | Other device preferences | Dark scheme, more contrast, forced colors and enlarged text all followed by default; application may override | Recommended. |
| A25 | Adaptive layout | Width ranges, adaptive navigation, and also page scaffolds | Departure. Recommended stopped short of scaffolds. The owner gave no reason. |
| A26 | Icons | Material Symbols built in | Departure. Recommended was any icon with Material Symbols optional. The owner gave no reason. |
| A27 | Typeface | Recommend, do not bundle | Recommended. |
| A28 | Shape system | Full system, staged: morphs components need first, complete shape library later | Recommended. |
| A29 | Icons against pay-for-use (follow-up to A26 and A11) | Symbols referenced by name; only the ones an application uses are delivered; any icon position still accepts a team's own icon | Recommended resolution. |
| A30 | Scaffolds against one-at-a-time adoption (follow-up to A25 and A11) | Optional components in a later Tier that affect only what is placed inside them | Recommended resolution. |
| A31 | ui-sdk version promise | One tested version per release | Recommended. |
| A32 | Upstream bug or gap | Work around, report upstream, mark it publicly; ship with a documented limitation if no workaround | Recommended. |
| A33 | Risk of ui-sdk stalling | Depend fully, no hedge | Departure. Recommended was to keep Theme, shape, and motion definitions usable without ui-sdk. The owner gave no reason. Also rejected: a layer that insulates teams from ui-sdk. |
| A34 | Spec revisions | Dated reference, deliberate updates | Recommended. |
| A35 | Communicating readiness | One public table, three levels: planned, preview, released | Recommended. |
| A36 | Breaking changes in preview | Allowed, always with a written guide | Recommended. |
| A37 | Human documentation | Site with live examples and code per framework side by side, plus guides; no theme builder | Recommended. The chosen option left a visual theme builder for later. |
| A38 | Forms | Standard form behavior, Material display of states | Recommended. Rejected: built-in validation rules, and display only. |
| A39 | Adjacent items | All four offered were selected: checks teams can run, migration guides, Theme colors from an image, design-tool kit. The owner added a fifth in their own words: "A nice to have would also be to help them design their own components using material design so that new things are covered by the whole design system by default. This could be as simple as guidance for an agent in the skill" | The interviewer had leaned against image colors and the design kit. |

## Phase B rulings (resolution)

| # | Question | Ruling | Ground |
| :--- | :--- | :--- | :--- |
| B1 | Fidelity reference | A pinned commit of Compose Material3 `1.5.0` for numbers, with pinned color and shape sources; the specification site, read on a recorded date, for behavior, anatomy and web guidance | Solid: files read directly (sources S2 to S4). Recommended. |
| B2 | Deviations | One published list; accessibility wins over the reference | Recommended. |
| B3 | Rigor | Values generated from the reference and re-checked automatically; appearance and motion reviewed by a person with pictures kept; no per-requirement evidence | Recommended. The owner's `m3e-gpui` pace (foundations, no components after three months) was named as the reason to choose deliberately. |
| B4 | First Tier | About eight families that span the risks: button family with press shape change, text field, a selection control such as the switch, card, menu, dialog, width-adaptive navigation, loading indicator | Recommended. |
| B5 | Order of the adjacent items | Team-runnable checks and design-your-own guidance alongside components; migration guides, image colors and design kit after full coverage | Recommended. |
| B6 | Browsers | The widely available set; newer features only as enhancement, never required | Recommended. Source S6. |
| B7 | Naming | Rule now: no Google mark in product or package names (the chosen option named "Material" and "Google"), described as an independent implementation, with a not-affiliated notice. The name itself is deferred by the owner to before first public release | Thin: Google's position on "Material" in third-party names was not confirmed (S5). Registered as OD-01. |
| B8 | License | Apache License 2.0 | Recommended. Matches every upstream source (S5). |
| B9 | Measurable targets | Exact now where countable; download weight, responsiveness and motion smoothness deferred until First Tier can be measured, with the risk named | Recommended. |

## Framework defaults stated back, not asked

- **Archetype:** Library/SDK, no secondary.
- **Browser-provided agent tools:** no promise; documented as experimental at most (S6).
- **Behaviors taken from the Foundation Library's documentation without a separate ruling** are recorded as `assumed` in `prd/capabilities.yaml`: approval for actions marked as needing a person, identifying and refusing agent changes, Theme scoping to a region, the type scale, the motion schemes, elevation and feedback states, and the list of documentation guides.

## Sourced preferences carried forward

From the owner's standing instructions: Bun over other package managers and runtimes; devenv environments; ESM only; branches named `type/description`; commit messages descriptive, with no AI attribution; verification before presenting; prose never hard-wrapped; model choice by role (Sonnet for exploration, Haiku for heavy web research, Opus for workers and reviews).

## Pinned sources

All checked on 2026-11-28. Items the research could not confirm are marked.

| Id | Source | Checked against | Supports |
| :--- | :--- | :--- | :--- |
| S1 | Installed packages `@ui-sdk/core`, `@ui-sdk/svelte`, `@ui-sdk/web` (package docs, `package.json` exports, `custom-elements.json`, `dist/web.css`) | `0.1.0-beta.17` | About 55 headless components, the same set in Svelte and web components; no FAB, chip, card, badge, app bar, navigation bar or rail, list, button group or split button; no ripple or animation runtime, only spring math in `core/gesture` and a Drawer that settles as a spring sampled into `linear()`; `agent` and `history` marked experimental; "hasn't reached 1.0 yet, so any of these can still change"; Svelte peer `>=5.33`; server rendering supported; no supported-browser statement. |
| S2 | https://developer.android.com/jetpack/androidx/releases/compose-material3 | Read in part | Compose Material3 `1.5.0` stable on 2026-11-18. |
| S3 | `androidx/androidx`, `compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/` | Branch `androidx-compose-material3-release` at `919e948eaa` (120 files); `main` (132 files) | Generated token files with Expressive content; spring values (Expressive default spatial: damping 0.8, stiffness 380; Standard default spatial: 0.9, 700); `MaterialShapes.kt` defines 35 shapes. No `1.5.0` git tag found: the exact commit is unverified and must come from the release notes' commit range. |
| S4 | https://github.com/material-foundation/material-color-utilities and npm `@material/material-color-utilities` | `0.4.0`, published 2026-01-21 | Official TypeScript color library, actively maintained; the published package covers the 2021 and 2025 color specifications. |
| S5 | License texts and repositories: `google/material-design-icons`, `googlefonts/googlesans-flex`, androidx, material-color-utilities; Google trademark guidelines | Fetched through a summarizing tool; quotes close to verbatim | Apache-2.0 for Compose tokens, color utilities and Material Symbols; Google Sans Flex under the SIL Open Font License; Material Symbols can be loaded by icon name. **Unverified:** whether "Material" is a protected Google brand feature for third-party names; the terms of m3.material.io content; the license of `graphics-shapes` specifically. |
| S6 | webstatus.dev API; https://webmachinelearning.github.io/webmcp/ (draft dated 2026-11-24) | 2026-11-28 | `linear()` easing, `light-dark()`, cascade layers, `color-mix()`, `prefers-contrast` and `forced-colors` are widely available; `@property`, `@starting-style`, popover and `shape()` are newly available; `corner-shape` is Chromium-only. Browser-provided agent tools are a community draft, in origin trial only (trial details from secondary sources, unverified). |
| S7 | https://m3.material.io | Rendering fetch | Component measurement text is readable (for example button corner sizes per size); token tables came back empty; the site has no version. |
| S8 | https://github.com/material-components/material-web | Repository README and roadmap | "MWC is in maintenance mode pending new maintainers"; no Expressive plans. |
| S9 | https://github.com/matraic/m3e, https://github.com/kyra-labs/m3exp-web | READMEs | Two existing community libraries; the second pins Compose Material3 `1.5.0-beta01` and is browser-only. |
| S10 | `~/GitHub/m3e-gpui` at `b13f5e8` (2026-11-01) | Read-only survey, spot-checked | Background only, by ruling A3. Source of the 36-family count and the list of superseded components used to frame A8. |

## Authorization and stop boundary

- **Authorized:** write the Stage 1 files from this record, validate, and commit them on `chore/init-constitution`.
- **Review:** at the owner's request, an isolated reviewer checked the Stage 1 files against the stage skill, this record, and Google style, and returned findings directly; no review file was kept. The fixes are `prd/changelog.yaml` v0.1.1.
- **Stop:** after the Stage 1 commit, for the owner's review. The Architecture interview does not start until the owner says so. Nothing is pushed and no pull request is opened without a further instruction.

## Carried to later stages

- A spike was proposed in conversation before the interview and not yet agreed: prove that one Material appearance holds across Svelte and web components for three components (a button with press shape change and ripple, a FAB menu as a new component, and a menu or date picker). It belongs to the Architecture or TechSpec interview.
- The exact androidx commit for Compose Material3 `1.5.0` must be established in Stage 3.
- Download-weight and responsiveness targets are to be set once First Tier components exist.
