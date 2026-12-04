# Theme composition and packed consumers

## Theme regions

The public browser tests cover prepared attributes and CSS before activation, followed by `applyRegionSettings` and `applyTheme`. The shared target initially read the prepared `8px` component shape and then used the runtime Theme's inline `16px` override. A descendant with only a contrast marker inherited the runtime shape and colors. Managed medium, standard, and automatic descendants with matching prepared CSS kept the prepared `8px` shape and selected their own contrast colors. A nested Theme kept its own `24px` shape.

For the workspace Theme, `primary-container` light and dark declaration pairs were `#a9eefa` and `#265962` at standard contrast, `#387e89` and `#4b7c85` at medium, and `#025b66` and `#7aacb5` at high. With device contrast set to more, an automatic region nested inside a standard region selected the high-contrast pair. Filled Cards using `var(--md-sys-color-primary-container)` as a component override painted their own region's selected color before and after activation. Both device preference cases passed on Chromium, Firefox, and Playwright WebKit, and on Chromium 125.

## Contrast reports

The packed Vite fixture tested a deliberately failing Theme in both development and production. The structured report checked 91 pairs and reported the light standard `on-primary` and `primary` pair at `1:1` against a `4.5:1` minimum. Both supplied `#345678` values remained intact. In the same fixture, a symbol diagnostic and the duplicate Core diagnostic each appeared once in development. Production emitted neither diagnostic and still returned the same structured contrast result. The structured report covers the supported consumer need tested here, so the approved retirement of the extra catalog integration applies.

## Package metadata

Built and packed the same Core contents with five manifest variants. The variants were no `sideEffects` field, `false`, CSS and direct diagnostics only, all CSS and JavaScript, and the selected allowlist. Used Vite 8.4.0 and Bun 1.4.4 to build minified browser consumers in development and production. The workloads exercised Theme and settings with the package CSS, a root Button description import, a used symbol diagnostic, and direct and transitive registration through separate copies of Core and the Foundation Library. In the isolated fixtures, ran `vite build --outDir <output>` with `NODE_ENV` set to the build environment, and `bun build app.ts --target=browser --minify --outdir=<output>` with `--production` added for production. Summed the emitted JavaScript file sizes before and after gzip compression and checked the built pages in Chromium.

| Theme/settings workload | No field, JS bytes | Selected, JS bytes | No field, gzip bytes | Selected, gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| Vite | 97,814 | 95,856 | 23,845 | 23,405 |
| Bun | 101,616 | 99,648 | 24,190 | 23,751 |

The Theme and settings workload was repeated on the final implementation with the no-field and selected variants. The emitted CSS and computed Theme value matched in both bundlers. The other workload and registration observations below are from the full comparison at `b3c5fe5`. The pack layout and registration implementation remained the same. The duplicate scenarios emitted one Core duplicate, one Foundation duplicate and one Foundation version warning each in development, and no reports in production. The `false` variant lost warnings in the bare-import workload. The CSS-and-direct-diagnostics variant lost transitive duplicate warnings. Preserving all JavaScript kept the effects but gave no raw JavaScript savings. These observations support the selected allowlist for the shipped layout and tested consumers.
