# Spike report: OD-05 Packaging and one copy

## Effort budget

- **Budget:** 3 story points
- **Spent:** 3 story points. Cut: Vite builds for the pnpm, Yarn, and Bun consumers (only the npm consumer was bundled); the Svelte and React Vite plugins in any consumer but npm; a stub for the web components adapter; any real publish.

## Question

- **Owner:** OD-05
- **Decision this spike must produce:** whether "pnpm workspace, published with npm" holds, or the repository should use "npm workspaces".
- **Enough evidence:** packed manifests with every `workspace:` and `catalog:` reference rewritten in all four dependency fields; tarballs that install under npm, pnpm, Yarn, and Bun with one physical copy of `@scope/core` and of `@ui-sdk/core`, and the same module instances in both adapters; a development-only module that production builds leave out.

## Context and objective

- **Triggering upstream file or section:** `.constitution/reports/open-decisions.yaml#OD-05`; the one-copy rule in `architecture/containers.md` ("A page loads one copy of the library and one copy of the Foundation Library"); `architecture/risks.md` risks 6 and 11; `prd/capabilities.yaml` CAP-041, CAP-048, CAP-067, CAP-068, and CAP-069.
- **Target:** the boundary between the monorepo and a team's install: manifest rewriting at pack time, peer resolution per package manager, export condition selection per runtime and bundler, and detection of a second copy.
- **Archetype / surface:** Library/SDK; the published core package and the Svelte and React adapter packages.

## Codebase baseline

- **State today:** no source code and no workspace manifest. The repository has a devenv environment with Node 24, pnpm, and npm.
- **Discovered constraints:**
  - `@ui-sdk/core`, `/svelte`, `/react`, and `/web` 0.1.0-beta.17 are ESM-only, have no `dependencies`, and peer on `@ui-sdk/core` `^0.1.0-beta.17`. The beta.19 adapters peer on `^0.1.0-beta.19`.
  - `@ui-sdk/core` selects its own development checks the way the spike's stub does: an `imports` map (`#dev`, `#name-check`) with `development` and `default` conditions, choosing `dev.js` or `dev-stub.js`. ui-sdk's development warnings therefore follow the same condition rules as the library's.
  - No ui-sdk package exports a version constant. `renderVersion` in `@ui-sdk/core/renderer` is a per-instance render counter. Every ui-sdk package exports `"./package.json": "./package.json"`, so `import pkg from "@ui-sdk/core/package.json" with { type: "json" }` is the only public way to read the installed version. It worked in Node 24, Bun 1.4.4, Vite 8.4.0, and webpack 5.113.0.
  - `@ui-sdk/svelte/agent` and `@ui-sdk/react/agent` re-export `createAgent` from `@ui-sdk/core/agent` (per their `.d.ts`). Comparing those functions shows which core each ui-sdk adapter resolved, through public entries only.
  - `@ui-sdk/react` has no `.` export. `@ui-sdk/svelte` ships 395 `.svelte` files and needs the Svelte compiler in a bundler.
  - ui-sdk's shipped skill tells Solid users to add `optimizeDeps: { exclude: ["@ui-sdk/core"] }` so the app and adapter "share one copy of the core in development"; its agent docs say to import `createAgent` from the same package as the components "so they share one copy of the core." ui-sdk printed no warning of its own when two copies loaded.

## Decisive pilot or probe

- **Revision and environment:** Node 24.22.2; pnpm 12.9.0 for the workspace, and 12.23.0 in the consumer made by `pnpm init`, which pinned `devEngines.packageManager` and downloaded that version; npm 11.19.1; Yarn 4.19.0 through Corepack 0.36.0, with no global install; Bun 1.4.4; Vite 8.4.0, `@sveltejs/vite-plugin-svelte` 7.3.2, `@vitejs/plugin-react` 6.3.0; webpack 5.113.0; Chromium from Playwright 1.64.1; `@ui-sdk/*` 0.1.0-beta.17 and `@ui-sdk/core` 0.1.0-beta.19; Svelte 5.59.2; React 19.3.1; Linux. Scratch directory outside any repository, deleted afterwards. Nothing was published and no registry login existed.
- **Public interface and command:**
  - Stubs, version 0.1.0. `@scope/core` exports a function, `version`, a per-copy token, and a registry at `globalThis[Symbol.for("@scope/core/registry")]` that records each `@ui-sdk/core` identity it is given. Its `imports["#report"]` maps `development` to `./report-dev.js` and `default` to `./report-noop.js`. The development module reads `@ui-sdk/core/package.json` and reports a version other than the verified one. `@scope/svelte` and `@scope/react` peer on `@scope/core` with `workspace:*`, and on `@ui-sdk/core`, their `@ui-sdk/<framework>`, and their framework with `catalog:`, mirrored in `devDependencies`. A fourth stub, `@scope/fields`, was only packed, to cover `dependencies`, `optionalDependencies`, `workspace:^`, `workspace:~`, and a named catalog.
  - `pnpm -r pack`, then `npm publish <tarball> --dry-run --access public`, with and without `--provenance`, under an empty npm user config.
  - Consumers: `npm install`, `pnpm add`, `yarn add`, and `bun add` of the three tarballs plus `@ui-sdk/core @ui-sdk/svelte @ui-sdk/react svelte react react-dom`. A Node script imports both adapters and compares identities with `===`. It ran under `node` and `bun`, each with and without `--conditions=development`.
  - Bundles: `vite build`, `vite build --mode development`, `NODE_ENV=development vite build`, and the Vite dev server, each page opened in Chromium. A bundler plugin listed the module files in each output. `bun build` and webpack built the same page.
- **Expected observation:** if pnpm leaves any `workspace:` or `catalog:` reference in a packed manifest, or if any package manager yields two copies or two module instances from these tarballs, the pnpm option fails. If the development module reaches a production build, the condition approach fails CAP-068.
- **Observed result:**
  - Packing with pnpm 12.9.0. 0 `workspace:` or `catalog:` strings remained in the 4 packed manifests. `exports` and `imports` were copied unchanged. Tarballs were 1,037 bytes for the core and 477 and 490 bytes for the adapters.

    | Field | `workspace:` became | `catalog:` became |
    | --- | --- | --- |
    | `dependencies` | `workspace:^` → `^0.1.0` | `^0.1.0-beta.17` |
    | `peerDependencies` | `workspace:*` → `0.1.0` (exact); `workspace:~` → `~0.1.0` | `^0.1.0-beta.17`, `^5.59.2`, `^19.2.0` |
    | `devDependencies` | `workspace:*` → `0.1.0` | `catalog:default` → `^0.1.0-beta.17` |
    | `optionalDependencies` | `workspace:*` → `0.1.0` | `catalog:pins` → `19.2.0` (exact, as the catalog holds it) |

  - `npm publish --dry-run` accepted all 4 pnpm tarballs (exit 0). It printed only `This command requires you to be logged in to https://registry.npmjs.org/ (dry-run)`. With `--provenance`, it printed nothing about provenance and exited 0, so a dry run proves nothing about provenance.
  - Hazard: `npm pack` run inside a pnpm workspace package kept `"@scope/core": "workspace:*"` and `"svelte": "catalog:"` in the tarball. `npm publish --dry-run` accepted that tarball too, with no warning. Installing that manifest with npm fails with `EUNSUPPORTEDPROTOCOL Unsupported URL Type "workspace:": workspace:*`.
  - Consumers with the full install command. Every row's registry read `{"scopeCore":1,"uiSdkCore":1}`.

    | Package manager | Install | Peer warnings | Copies of `@ui-sdk/core` / `@scope/core` | Adapters share `@scope/core` | Adapters share `@ui-sdk/core` | ui-sdk adapters share `@ui-sdk/core/agent` |
    | --- | --- | --- | --- | --- | --- | --- |
    | npm 11.19.1 | exit 0 | none | 1 / 1 | true | true | true |
    | pnpm 12.23.0 | exit 0 | none | 1 / 1 | true | true | true |
    | Yarn 4.19.0, Plug'n'Play (default) | exit 0 | none; YN0092 says PnP's ESM loader is experimental | 1 archive and 1 lock entry each; 1 virtual instance of `@scope/core` | true | true | true |
    | Yarn 4.19.0, `nodeLinker: node-modules` | exit 0 | none | 1 / 1 | true | true | true |
    | Bun 1.4.4 (hoisted) | exit 0 | none | 1 / 1 | true | true | true |

    pnpm 12.23.0 also printed `Packages awaiting approval: @ui-sdk/core skills`, which isn't about peers.
  - Consumers that requested only the three tarballs. npm, pnpm 12.9.0, and Bun installed every peer, with 1 copy of each and all identities true. Yarn installed 3 packages, printed 6 YN0002 warnings (`doesn't provide @ui-sdk/core ... requested by @scope/core`), and the import failed: `@scope/svelte tried to access @ui-sdk/core (a peer dependency) but it isn't provided by your application`.
  - Version drift: `@ui-sdk/core@beta` (beta.19) with the adapters at beta.17.

    | Package manager | Peer `^0.1.0-beta.17` | Peer `0.1.0-beta.17` (exact) |
    | --- | --- | --- |
    | npm | exit 0, no warning | exit 1, `ERESOLVE unable to resolve dependency tree`; nothing installed |
    | pnpm | exit 0, no warning | exit 0, `[WARN] Issues with peer dependencies found`; `pnpm peers check` lists `✕ unmet peer @ui-sdk/core  Installed: 0.1.0-beta.19  Wanted: 0.1.0-beta.17` |
    | Yarn (PnP) | exit 0, no warning | exit 0, YN0060 `... version 0.1.0-beta.19 ... doesn't satisfy what @scope/core and other dependencies request (0.1.0-beta.17)` |
    | Bun | exit 0, no warning | exit 0, no warning |

    Every successful drift install had 1 copy of each package. With the `development` condition, the stub printed `[SCOPE_DEV_REPORTER] @ui-sdk/core 0.1.0-beta.19 is installed; this release was verified with 0.1.0-beta.17` and kept running. Without it, nothing printed.
  - Conditions and copies per runtime and bundler. "Dev hits" counts the development module's marker string in the output; "Copies" is the number of `@ui-sdk/core` package roots and `@scope/core` registry keys in the output.

    | Tool and command | Selected | ui-sdk `#dev` file | Dev hits | Copies | Output bytes |
    | --- | --- | --- | --- | --- | --- |
    | `node`, `bun` (runtime) | `default` | not checked | n/a | registry 1 / 1 | n/a |
    | `node --conditions=development`, `bun --conditions=development` | `development` | not checked | n/a | registry 1 / 1 | n/a |
    | `vite build` | `default` (NODE_ENV `production`) | `dev-stub.js` | 0 | 1 / 1 | 60,276 |
    | `vite build --mode development` | `default` (NODE_ENV stayed `production`) | `dev-stub.js` | 0 | 1 / 1 | 60,276 |
    | `NODE_ENV=development vite build` | `development` | `dev.js` | 2 | 1 / 1 | 96,017 |
    | Vite dev server, in Chromium | `development` | not checked | n/a | registry 1 / 1 | n/a |
    | `bun build` (no flag) | `development` | not checked | 2 | 1 registry key | not recorded |
    | `bun build --production` | `default` | not checked | 0 | 1 registry key | not recorded |
    | `webpack --mode production` | `default` | not checked | 0 | 1 registry key | not recorded |
    | `webpack --mode development` | `development` | `dev.js` | 2 | 1 registry key | not recorded |

    Vite documents its default client conditions as `['module', 'browser', 'development|production']`. The last entry becomes `production` only when `process.env.NODE_ENV === 'production'`, and `vite build --mode development` leaves NODE_ENV at `production`.
  - Real components. A page rendered ui-sdk's Svelte `Button` and React `Button`, with the Svelte and React Vite plugins. One `createAgent()` from `@ui-sdk/svelte/agent` listed `button:Svelte save` and `button:React save` in the dev server, the `NODE_ENV=development` build, and the production build. Both builds had 1 root of `@ui-sdk/core` and of `@scope/core` (362,557 bytes in production, 604,745 in development).
  - Forced duplicate. beta.19 was extracted into a nested `node_modules` of the npm consumer, giving 2 physical copies. v1 of the stubs registered only the core each stub imports. v2 also registered the `createAgent` each adapter receives from `@ui-sdk/<framework>/agent`.

    | Second copy placed under | v1 registry | v2 registry | Development report (Node, Bun, Chromium) | Production and `default` |
    | --- | --- | --- | --- | --- |
    | `@scope/react` | 2, detected | 2, detected | `2 copies of @ui-sdk/core are loaded, seen by @scope/core, @scope/react` | silent |
    | `@ui-sdk/react` | 1, missed | 2, detected | `2 copies of @ui-sdk/core are loaded, seen by @scope/core, @ui-sdk/react` | silent |

    With the second copy under `@ui-sdk/react`, Vite put 2 roots of `@ui-sdk/core` in both the production and development output. The v2 production bundle without a duplicate was 55,397 bytes, so the extra registration cost nothing on this page, where both adapters already import the agent entry.
  - npm workspaces fallback (step 7), same three stubs with literal versions.

    | Check | pnpm workspace | npm workspaces |
    | --- | --- | --- |
    | Strings in source manifests | 16 `catalog:` references to 6 catalog entries; 4 `workspace:*` | 16 literal ranges; 4 literal `0.1.0` |
    | Rewritten at pack | all 4 fields by `pnpm pack`; nothing by `npm pack` | nothing, and nothing needs it |
    | Packed manifests | identical to npm's for core, Svelte, and React, with keys sorted | identical |
    | Undeclared `import "svelte"` from `packages/react` | `ERR_MODULE_NOT_FOUND` | resolves |
    | Undeclared `import "@ui-sdk/svelte/agent"` from `packages/react` | `ERR_MODULE_NOT_FOUND` | resolves |

  - Unproven:
    - Real publishing with provenance, from either `npm publish <tarball> --provenance` or pnpm 12's own `pnpm publish --provenance`. npm's docs require GitHub Actions or GitLab CI/CD on a cloud-hosted runner, `id-token: write`, and a public `repository` field that matches the source repository, case-sensitively. They don't say whether a pre-built tarball is supported. Trusted publishing is also untested.
    - The web components adapter, since no `@ui-sdk/web` stub was built.
    - Server rendering conditions (Vite SSR, SvelteKit) and the React framework's bundlers (Next.js with webpack or Turbopack), plus Rollup, esbuild, and Rspack.
    - Vite with the pnpm, Yarn PnP, and Bun consumers.
    - A duplicate that a package manager produces on its own (both were forced), and a second copy of `@scope/core` (the check exists, but no run exercised it).
    - Older package managers (npm 10, pnpm 10, Yarn 1, Bun below 1.4) and TypeScript `types` resolution.

## Options and trade-offs

The two options produce byte-for-byte equal dependency fields in the tarballs, so teams see the same install under either. They differ only inside the repository.

| Criterion | pnpm workspace, published with npm | npm workspaces |
| --- | --- | --- |
| Consumer result, 4 package managers | 1 copy each, all identities true | same tarball contents, so the same |
| Rewriting at pack | complete in all 4 fields, with `pnpm pack` only | none needed |
| Shared versions | 6 catalog entries | 16 range strings repeated across 3 manifests |
| Undeclared imports in the library's own packages | fail at once, 2 of 2 | resolve, 2 of 2; the same import then fails for teams on pnpm (`ERR_MODULE_NOT_FOUND`) and Yarn PnP |
| Release hazard | `npm pack` or `npm publish` in a package directory ships `workspace:*` and `catalog:`, and npm's dry run accepts it | none |
| Tools in a release | pnpm packs, npm publishes | npm only |
| Provenance | unproven for a pnpm-packed tarball | documented for `npm publish`, unproven here |

OD-05's concern that "packing may not rewrite internal references in every field" didn't hold: pnpm 12.9.0 rewrote all four fields.

Peer range on ui-sdk, either option:

| Range | Newer beta installed | Development report |
| --- | --- | --- |
| `^0.1.0-beta.17` | installs under all 4, 1 copy | prints both versions and keeps running |
| `0.1.0-beta.17` exact | npm fails with ERESOLVE; pnpm and Yarn warn; Bun is silent | same, when the install succeeds |

## Recommendation

- **Chosen option:** pnpm workspace, published with npm
- **Conditions the evidence requires:**
  - Pack with pnpm (`pnpm -r pack`) and publish those tarballs with `npm publish <tarball>`. Never run `npm pack` or `npm publish` in a package directory. The release must fail when any packed manifest contains `workspace:` or `catalog:`, because npm's dry run doesn't catch it.
  - `workspace:` and `catalog:` may be used in all four dependency fields. The adapters peer on the core with `workspace:*`, which packs to the exact version.
  - The core and every adapter list ui-sdk, frameworks, and the library core only in `peerDependencies` (mirrored in `devDependencies`), never in `dependencies`. With peers, every package manager gave 1 copy.
  - Peer on ui-sdk with `^0.1.0-beta.17`, not an exact pin. Report a different installed version from the development module only, read through `@ui-sdk/core/package.json` (CAP-069).
  - Duplicate detection registers both the core the library imports and the core each ui-sdk adapter resolves (`createAgent` from `@ui-sdk/<framework>/agent`). Registering only the library's own import missed 1 of 2 placements.
  - Install docs list every peer explicitly, because Yarn doesn't install peers. Development docs say that a Vite development build needs `NODE_ENV=development`, because `--mode development` alone selects `default`, and that `bun build` selects `development` unless given `--production`.
  - A first real publish with `--provenance` from CI must succeed before the release flow is final.
- **Why it fits:**
  - The tarballs met the one-copy rule under npm, pnpm, Yarn (both linkers), and Bun. Both adapters saw one `@scope/core` and one `@ui-sdk/core`, and one Agent Bridge covered Svelte and React on one page (CAP-041, CAP-067).
  - A strict layout catches the undeclared imports that would break teams on pnpm and Yarn PnP. Catalogs keep 16 range strings in 6 entries.
  - The `imports` condition kept the development module out of Vite production builds, `vite build --mode development` included, and out of webpack and `bun build --production` (CAP-068). ui-sdk uses the same mechanism for its own checks.
- **Rejected options:**
  - npm workspaces: produces the same tarballs, so it adds nothing for teams. It hides undeclared imports (2 of 2 resolved) and drops the catalog. It removes only the release hazard, and a manifest check covers that.

## Downstream impact

- **ADRs to write or update:** none exist yet. Stage 3 should record, in one ADR, the pnpm workspace with catalogs, the pack-with-pnpm, publish-with-npm flow and its manifest check, the peer-only dependency policy and caret range on ui-sdk, the `imports`-based development module, and the two-copy registry.
- **Tickets unblocked:** none
- **Work still held:** the release pipeline's provenance step, until a first publish from CI shows that `npm publish <tarball> --provenance` works for a pnpm-packed tarball.
- **Register entry closed:** OD-05, chosen option "pnpm workspace, published with npm".
- **Tickets to add or split:** when Stage 4 plans:
  - a release check that rejects `workspace:` and `catalog:` in packed manifests;
  - a provenance trial publish;
  - the development module's version report and two-copy registry, including the registration through ui-sdk adapters;
  - a CI matrix that installs the packed tarballs with npm, pnpm, Yarn PnP, and Bun and runs the identity check, plus a Vite production build that asserts 0 development markers.
- **Spec edits required:**
  - Stage 3: `tech-spec/stack.yaml` pins pnpm 12 with catalogs for the workspace and npm 11 for publishing.
  - Stage 2: `architecture/risks.md` risk 6 can cite this spike: with peers only, packaging gives one copy under all four package managers. Risk 11: detection and a development report of a second copy work, provided the registry also sees the core that each ui-sdk adapter resolves. The one-copy rule in `containers.md` stands unchanged.
  - Capabilities affected: CAP-041 and CAP-067 (one bridge and one core on a mixed page, confirmed); CAP-048 (production output carries no development module); CAP-068 (development-only reporting holds for production builds, with the Vite and Bun caveats above); CAP-069 (the installed version is readable at run time through the `./package.json` export, and a caret range keeps newer betas installable).
