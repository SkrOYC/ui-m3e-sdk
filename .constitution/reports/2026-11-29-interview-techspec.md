# Interview record: TechSpec

- **Date:** 2026-11-29
- **Target:** TechSpec (Stage 3), decisions pass, Greenfield. Upstream: `prd/` v0.2.0, `architecture/` v0.0.2.
- **Channel and format:** as in the earlier records. Full sweep; options with reasoning on every question.
- **Standing preferences added by the owner:** spike limits apply per interview, not across the constitution; never guess how to configure a tool, always check its public reference; scaffold leftovers don't stay, and a stage's first pass is v0.0.1.

## Rulings

"Departure" marks where the owner didn't take the recommendation.

| # | Question | Ruling | Note |
| :--- | :--- | :--- | :--- |
| T1 | Bun or Node, given the owner's standing Bun preference | Choose from the open-source ecosystem's point of view; the Bun preference doesn't apply to this project | The owner's words: "see this as a whole ecosystem perspective being an open source project". Consequence: Node is the tool runtime. |
| T2 | Getting real browsers | A devenv environment in this repository provides them | Recommended. Committed separately from the constitution. |
| T3 | Who changes the code during preview | The owner and the agents the owner directs; issues welcome, outside pull requests not solicited | Recommended. |
| T4 | Where checks run | Locally and on a hosted service for every change; a Release is built and published from the hosted service | Departure. Recommended was local by default with the hosted service for Releases. The owner gave no reason. |
| T5 | Hosting and visibility | GitHub, public once the name is chosen (OD-01) | Recommended. |
| T6 | Commit convention | A type prefix with a full descriptive body | Recommended. Existing commits on the branch stay as written. |
| T7 | Oldest browsers and Safari | Oldest Chromium and Firefox locally; real Safari in the cloud before each Release | Recommended. Amended by T18. |
| T8 | Documentation hosting | Cloudflare | Recommended. |
| T9 | Organizing the two designs | Two complete stack designs, compared decision by decision | Recommended. |
| T10 | Who designs | Opus, and an OpenAI Codex model through the owner's Codex skill | Departure. Recommended was Opus and Fable. The owner gave no reason. |
| T11 | Repository package manager | pnpm | Recommended. The designers split; confirmed by `SPK-MEW-OD005`. |
| T12 | Names of design values as CSS custom properties | Google's `--md-` names | Recommended. The designers split. Google's position on these names is unconfirmed. |
| T13 | Material Symbols delivery | A subset of the variable font | Departure. Both designers and the recommendation chose per-icon image files. Tested by `SPK-MEW-OD004`. The owner gave no reason. |
| T14 | Declaring the ui-sdk version | A compatible range, with a development report on mismatch | Recommended. Follows rulings A31 and C12. |
| T15 | Spikes | Three approved: real browsers, icon font subset, packaging and one copy | A React adapter spike was offered and left to the First Tier. |
| T16 | Pressed shape, given the browser's pressed state misses keyboard presses | Script marks the press for every input; styles still cover pointer presses before script loads | Recommended. |
| T17 | A spring loses its speed when a press is interrupted | Scripted press motion from the start | Departure. Recommended was to accept it as a Deviation and revisit at appearance review. The owner gave no reason. |
| T18 | Oldest Firefox can't be obtained locally | Oldest Chromium locally; oldest Firefox and real Safari in the cloud at Release | Recommended. Amends T7. |
| T19 | The cloud route can't run through the main test tool, and the old versions a service carries are unverified (asked after review) | An open decision, OD-06, with a working assumption; the task plan schedules its spike ahead of Release work | Recommended. Rejected: deciding the vendor and driver now; dropping the cloud run during preview. |

## The two designs

Both designers had one brief: the binding `prd/` and `architecture/` files, rulings T1 to T8, and the verified facts below. Neither saw the other's work or the interviewer's view.

**Converged independently:** Node as the tool runtime; TypeScript 6; `tsdown` unbundled and `@sveltejs/package`; six lockstep packages (a shared core, three adapters, a symbols tool, team checks); a marker only the library writes; three levels of custom properties with component values read through fallbacks; prepared Themes as CSS scoped to a region; a purpose-built reader for the Compose token files with saved JSON and a drift check; `material-color-utilities` with the 2025 specification; springs sampled into `linear()`; the library's own port of the shape math; component descriptions as typed modules; the server markup step from `SPK-MEW-OD002`; a `development` export condition for reports; Playwright Test at the nixpkgs driver version, a second project for the oldest browsers, and cloud Safari; pictures kept in the repository; Astro with Starlight on Cloudflare; Changesets with npm trusted publishing; Biome with `svelte-check`; `size-limit`.

| Decision | Opus design | Codex design | Outcome |
| :--- | :--- | :--- | :--- |
| Package manager | pnpm with catalogs | npm workspaces | pnpm (T11, `SPK-MEW-OD005`) |
| ui-sdk peer range | `^0.1.0-beta.17` and a report | Exact pin | Range (T14, `SPK-MEW-OD005`) |
| Cascade | Unlayered, marker-first selectors | Declared layers | Unlayered (`SPK-MEW-OD003`) |
| Custom property prefix | The library's own | `--md-` | `--md-` (T12) |
| Symbols | CSS masks from per-icon SVG | Per-icon SVG assets and a manifest | Variable font subset (T13, `SPK-MEW-OD004`) |
| Shape vectors | Run the Kotlin source to produce them | Upstream vectors, unspecified | Run the Kotlin source |
| Oldest Firefox | The 1.44.1 project's Firefox 125 | A pinned Firefox 126 with another driver | Cloud at Release (T18) |
| Picture baselines | One set, produced in devenv | Per platform, produced on the hosted service | One set from devenv; revisit if machines differ |
| CSS build | Lightning CSS | Copy CSS as written | Copy as written; no transform is needed for the supported browsers |

## Spikes

All ran in real browsers through the devenv environment, except `SPK-MEW-OD005`, which needed none.

- **`SPK-MEW-OD003` (OD-03), 3 points.** Unlayered styles lost 0 or 1 of 208 declared properties to common host resets; layered styles lost up to 58. Server markup, forms, springs, and preferences held in Chromium 156 and 125, Firefox 157, and WebKit 27.2. The browser's pressed state doesn't apply on Enter, or on Space in Firefox. An interrupted spring restarts from rest. Firefox 125 and WebKit 17.4 couldn't be obtained.
- **`SPK-MEW-OD004` (OD-04), 3 points.** The font subset is feasible under seven conditions, chiefly addressing symbols by code point and shipping a blank fallback font. 8 symbols take 2,844 bytes. Nothing stray shows on a slow or failed load. The fill transition runs in three engines.
- **`SPK-MEW-OD005` (OD-05), 3 points.** pnpm rewrote every internal reference when packing. npm, pnpm, Yarn, and Bun each installed one copy of the library core and of ui-sdk. Packing with npm inside a package directory leaves references unrewritten, silently.

## Pinned sources

Checked 2026-11-29 unless noted. Versions are from the npm registry.

| Id | Source | Version | Supports |
| :--- | :--- | :--- | :--- |
| U1 | https://devenv.sh/supported-languages/javascript/ and `devenv search` in this repository | devenv 2.4.0 | `languages.javascript.enable`, `.package`, `.pnpm.enable`, `.npm.enable`; `pkgs.nodejs_24` 24.22.2, `pkgs.pnpm` 12.9.0, `pkgs.playwright-driver` 1.64.1. |
| U2 | https://wiki.nixos.org/wiki/Playwright | 2026-11-29 | The npm `playwright` version must equal the nixpkgs driver version; `PLAYWRIGHT_BROWSERS_PATH`, `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS`. |
| U3 | https://developer.android.com/jetpack/androidx/releases/compose-material3 and `androidx/androidx` | 1.5.0 at `919e948eaa351c590e7e6fc89d4014fad7a6e78c` | The pinned numeric reference; about 120 generated token files readable without a Kotlin parser. |
| U4 | npm `@material/material-color-utilities` | 0.4.0 | ESM; `specVersion` `'2021'` or `'2025'`, default 2021. |
| U5 | https://docs.npmjs.com/trusted-publishers; https://bun.sh/docs/pm/cli/publish | npm 11.5.1 or later | Trusted publishing needs the npm CLI on a hosted runner; `bun publish` can't generate provenance. |
| U6 | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/; npm `@sveltejs/package` | TypeScript 7.0.2; `@sveltejs/package` 3.0.3 | TypeScript 7 has no programmatic API yet; the Svelte packaging tool peers on `^6`. |
| U7 | https://playwright.dev/docs/browsers; Playwright release notes | 1.65.1 | Bundled WebKit isn't Safari; 1.44.1 ships Chromium 125, Firefox 125, WebKit 17.4. |
| U8 | webstatus.dev API | 2026-11-29 | `linear()`, `light-dark()`, nesting, `:has()`, `:state()` are widely available; `@scope` and `clip-path: shape()` are newly available; `clip-path: path()` and `corner-shape` are limited. |
| U9 | https://github.com/material-components/material-web/blob/main/docs/theming/README.md | `@material/web` 2.5.0 | `--md-ref-*`, `--md-sys-*`, and component names without a `comp` prefix. |
| U10 | https://docs.astro.build/en/guides/framework-components/ | Astro 7.4.13, Starlight 0.43.2 | Several frameworks' components on one page, rendered on the server. |
| U11 | https://agentskills.io/specification; https://llmstxt.org/ | `skills` CLI 1.9.1 | The installable-instructions format and the documentation index convention. |
| U12 | https://www.browserstack.com/open-source; https://www.browserstack.com/docs/automate/playwright/browsers-and-os (the second read by the stage reviewer) | 2026-11-29 | Free access for open-source projects. Through Playwright, the desktop offers Chrome, Edge, and Playwright's own builds, and Safari only on iOS. Its catalogue of old versions is unverified. |
| U13 | https://tsdown.dev/options/dts | tsdown 0.23.7 | Declarations are emitted without the compiler when `isolatedDeclarations` is on; per-file output keeps module directives. |
| U14 | https://vitest.dev/guide/browser/assertion-api | Vitest 5.1.2 | The in-browser picture assertion is marked experimental. |
| U15 | npm `axe-core` rule list | 4.14.1 | WCAG 2.2 rules are off by default and enabled by tag. |
| U16 | npm `@kyralabs/m3e-shapes` README | 1.8.0 | The only shape port with a parity claim, for graphics-shapes 1.0.1. |
| U17 | https://styledictionary.com/info/dtcg/ | Style Dictionary 5.8.0 | The 2025.10 token format isn't fully supported. |
| U18 | npm `@ui-sdk/react`, `@ui-sdk/svelte` manifests | 0.1.0-beta.17 | Peers: `react >=19`, `svelte >=5.33`; the registry's `latest` tag is beta.17 and `beta` is beta.19. |

## Unverified, carried into the files as assumed

- Real publishing with provenance from a tarball packed by pnpm.
- Firefox 125 and WebKit 17.4, and which old versions the cloud service offers.
- How symbols load in a development server, where the names aren't available at start-up.
- Bundlers other than Vite honoring the `development` condition.
- The React adapter and adaptive navigation fitting the description shape.
- The Kotlin run that produces shape vectors.

## Authorization and stop boundary

- **Authorized:** write the Stage 3 files and the small Stage 1 and Stage 2 updates these rulings need, validate, commit on `chore/init-constitution`, and have an isolated reviewer check the result.
- **Stop:** after that. The owner reads the whole constitution before Stage 4.
