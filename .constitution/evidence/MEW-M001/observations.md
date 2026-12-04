# Theme composition and packed consumers

## Theme regions

The public browser tests cover prepared attributes and CSS before activation, followed by `applyRegionSettings` and `applyTheme`. In the shared target, activation changed the component shape declaration from `8px` to an inline `16px`. Prepared medium, standard, and automatic contrast descendants kept their independently selected colors. After the fix, they inherited the `16px` shape. Before the fix they took the original prepared Theme's `8px` declaration. A nested Theme kept its own `24px` declaration and a descendant with only a contrast marker inherited the parent's colors.

For the workspace Theme, `primary-container` light and dark declaration pairs were `#a9eefa` and `#265962` at standard contrast, `#387e89` and `#4b7c85` at medium, and `#025b66` and `#7aacb5` at high. With device contrast set to more, automatic descendants selected high contrast. The test compares the declared pair and the computed browser color. Both cases passed on Chromium, Firefox, and Playwright WebKit, and on Chromium 125.

## Contrast reports

The packed Vite fixture tested a deliberately failing Theme in both development and production. The structured report checked 91 pairs and reported the light standard `on-primary` and `primary` pair at `1:1` against a `4.5:1` minimum. Both supplied `#345678` values remained intact. In the same fixture, a symbol diagnostic and the duplicate Core diagnostic each appeared once in development. Production emitted neither diagnostic and still returned the same structured contrast result. The structured report covers the supported consumer need tested here, so the approved retirement of the extra catalog integration applies.

## Package metadata

Built and packed the same Core contents with five manifest variants. The variants were no `sideEffects` field, `false`, CSS and direct diagnostics only, all CSS and JavaScript, and the selected allowlist. Used Vite 8.4.0 and Bun 1.4.4 to build minified browser consumers in development and production. The workloads exercised Theme and settings with the package CSS, a root Button description import, a used symbol diagnostic, and direct and transitive registration through separate copies of Core and the Foundation Library. In the isolated fixtures, ran `vite build --outDir <output>` with `NODE_ENV` set to the build environment, and `bun build app.ts --target=browser --minify --outdir=<output>` with `--production` added for production. Summed the emitted JavaScript file sizes before and after gzip compression and checked the built pages in Chromium.

| Theme/settings workload | No field, JS bytes | Selected, JS bytes | No field, gzip bytes | Selected, gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| Vite | 97,868 | 95,910 | 23,873 | 23,432 |
| Bun | 101,669 | 99,701 | 24,208 | 23,770 |

With the selected allowlist, the emitted CSS and the computed Theme value matched the controls. The duplicate scenarios emitted one Core duplicate, one Foundation duplicate and one Foundation version warning each in development, and no reports in production. The `false` variant lost warnings in the bare-import workload. The CSS-and-direct-diagnostics variant lost transitive duplicate warnings. Preserving all JavaScript kept the effects but gave no raw JavaScript savings. These observations support the selected allowlist for the shipped layout and tested consumers.
