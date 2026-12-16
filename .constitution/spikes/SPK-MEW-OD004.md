# Spike report: OD-04 Material Symbols as a font subset

## Effort budget

- **Budget:** 3 story points
- **Spent:** 3 story points. Not done: the Rounded and Sharp styles, Google Fonts' `icon_names` parameter, a dev server that grows the subset as modules arrive, build tools other than Vite, and browser versions older than the bundled Playwright engines.

## Question

- **Owner:** OD-04
- **Decision this spike must produce:** which of OD-04's options delivers Material Symbols by name, carries only the symbols an application uses, keeps the icon's space and the control's accessible name when the symbol can't load, and renders from a server without script: "Subset of the variable font" or "Per-icon image files with a crossfade".
- **Enough evidence:** a per-application subset that is small, keeps a `FILL` axis that animates in Chromium, Firefox, and WebKit, and shows nothing readable or stray in the icon position while the font is delayed or after it fails, measured in real browser engines.

## Context and objective

- **Triggering upstream file or section:** `.constitution/reports/open-decisions.yaml#OD-04`; `prd/capabilities.yaml` CAP-022, CAP-023, CAP-048, CAP-049, CAP-071, and CAP-072; `prd/constraints.yaml` NFC-05; `architecture/boundaries.yaml` BND-09; `architecture/risks.md` risk 7.
- **Target:** subsetting the Material Symbols variable font in JavaScript, how a symbol is addressed (ligature or code point), what the icon position shows under each `font-display` value while the font is delayed or failed, the animated `FILL` axis, accessible names, and finding symbol names at build time.
- **Archetype / surface:** Library/SDK; the Symbols build step (BND-09) and the icon position that the Framework Adapters (BND-07) render.

## Codebase baseline

- **State today:** no source code; the repository holds the constitution, agent skill files, and the devenv environment.
- **Discovered constraints:**
  - Source font: `material-symbols` 0.49.0 Outlined, 4,025,760 bytes as woff2, 6,683 glyphs, axes `FILL` 0..1, `wght` 100..700, `GRAD` -50..200, and `opsz` 20..48. The repository's `variablefont/` Outlined file is 4,001,808 bytes as woff2 and 10,744,832 bytes as TTF.
  - Ligatures live in the `rlig` feature, not `liga`.
  - 2,622 of the 6,683 glyphs are filled alternates. A `FeatureVariations` record swaps them in through the `rclt` feature when `FILL` is at least 0.98999. Of the sampled symbols, 3 of 8, 24 of 40, and 129 of 200 have an alternate.
  - All 4,304 names in the repository's `.codepoints` file map, through the cmap, to the same glyph their ligature produces (4,304 of 4,304). Some symbols have several code points; `home` is both U+E88A and U+E9B2.

## Decisive pilot or probe

- **Revision and environment:** `subset-font` 2.9.0, `fontkit` 2.0.4, `opentype.js` 1.3.4, `playwright` 1.64.1 with its Chromium, Firefox, and WebKit builds, Vite 8.4.0 (Rolldown 1.3.4), `@sveltejs/vite-plugin-svelte` 7.3.2, Svelte 5.59.2, `@material-symbols/svg-400` 0.49.0, Node 24, and Linux. The work ran in a scratch directory outside any repository, deleted afterwards.
- **Public interface and command:** `subsetFont(font, text, { targetFormat: 'woff2', variationAxes, noLayoutClosure, dropTables })` across 3 axis configurations, 4 addressing modes, and 8, 40, and 200 symbols. Browser pages were served locally. Playwright route handlers held or aborted the font request. Pixel counts came from screenshots, compared pixel by pixel. Playwright waits for `document.fonts.ready` before a screenshot unless `PW_TEST_SCREENSHOT_NO_FONTS_READY` is set; the loading runs set it.
- **Expected observation:** if a small subset keeps a working `FILL` axis and one addressing method shows nothing in the icon position while loading and after failure, the font subset is feasible; if every method shows readable text or a box, the per-icon images win.
- **Observed result:**
  - **Subset size in bytes (woff2) and glyph count.** "Code point" passes only the private-use code points. "Ligature" also passes the letters of the names. "Closure" is HarfBuzz's default layout closure.

    | Mode | Axes kept | 8 symbols | 40 symbols | 200 symbols | `FILL` alternates kept |
    | --- | --- | --- | --- | --- | --- |
    | Code point, closure | all four | 7,560 (12 glyphs) | 57,876 (65) | 240,028 (330) | yes |
    | Code point, closure | `FILL`, `wght` | 2,844 | 17,836 | 69,832 | yes |
    | Code point, closure | `FILL` | 1,572 | 7,660 | 27,716 | yes |
    | Code point, GSUB dropped | all four | 6,780 (9) | 47,700 (41) | 192,076 (201) | no |
    | Ligature, closure | all four | 1,292,720 (2,032) | 3,651,604 (6,046) | 3,960,036 (6,643) | yes |
    | Ligature, closure | `FILL`, `wght` | 357,712 | 308,532 | 335,132 | yes |
    | Ligature, no closure | all four | 7,848 (29) | 49,636 (69) | 196,612 (237) | no |
    | Ligature, no closure | `FILL`, `wght` | 3,712 | 17,508 | 63,916 | no |

    Every configuration succeeded. Ligature text with closure keeps every ligature that the names' letters can form, so 8 names pull in 2,032 glyphs. Pinned axes used `GRAD` 0, `opsz` 24, and `wght` 400.
  - **Axes in a browser.** Each 8-symbol subset rendered at 48 px at two values of each axis. Counts are symbols of 8 whose pixels changed. Results were the same in Chromium, Firefox, and WebKit.

    | Axes kept | `FILL` 0 vs 1 | `wght` 100 vs 700 | `GRAD` -50 vs 200 | `opsz` 20 vs 48 |
    | --- | --- | --- | --- | --- |
    | Full font | 3 | 8 | 8 | 8 |
    | All four | 3 | 8 | 8 | 8 |
    | `FILL`, `wght` | 3 | 8 | 0 | 0 |
    | `FILL` | 3 | 0 | 0 | 0 |

    `FILL` changes 3 of 8 in the full font too; `search`, `close`, `menu`, `check`, and `arrow_back` have no filled form.
  - **Fidelity against the full font**, at settings inside each subset's kept axes:
    - Chromium: 0 pixels differ for every code point and ligature subset with closure.
    - Firefox and WebKit: ligature subsets differ by 0 pixels. Code point subsets differ on 5 to 8 of 8 symbols: by up to 97 of 4,096 pixels at default axis values, and by up to 393 at other `wght` or `GRAD` values. The differences sit on glyph edges; side-by-side screenshots look the same, and the fonts' vertical metrics are identical. Chromium draws the same files with 0 differences, so the outlines match. Adding a Latin letter to the subset didn't remove the differences. The cause wasn't found.
  - **Lost alternates.** Measured in Chromium, at `FILL` 1, across 18 combinations of `wght`, `GRAD`, and `opsz`. Subsets without closure or without GSUB rendered differently from the full font in 10 of 18 combinations for `home` (up to 223 pixels), 10 of 18 for `settings`, and 13 of 18 for `favorite`. The code point subset with closure matched in 18 of 18 for every symbol.
  - **Loading and failure**, for `home` at 24 px. "Sized" is `width: 1em; height: 1em; overflow: hidden`; "unsized" takes the glyph's width. "Early" is shortly after the page's DOM is ready. "Late" is after the standard block period has ended while the font is still held. "Blank fallback" is code point addressing plus a generated 1,292-byte font that maps the same code points to empty glyphs 1 em wide, inlined as a `data:` URL and listed second in `font-family`.

    | Method, `font-display` | Engine | Early | Late | Failed | Unsized width change, then shift when the font arrives (px) |
    | --- | --- | --- | --- | --- | --- |
    | Ligature, `block` | Chromium, Firefox | nothing | readable text | readable text | +29.33 (Chromium), +40.6 (Firefox) |
    | Ligature, `block` | WebKit | nothing | nothing | readable text | +40.59 |
    | Ligature, `swap` | all three | readable text | readable text | readable text | +29.33 to +40.6 |
    | Ligature, `optional` | Chromium, Firefox | readable text, even with no delay; it stays after the font arrives | same | same | +29.33 to +40.6, permanent |
    | Ligature, `optional` | WebKit | nothing | nothing | readable text | +37.75 |
    | Code point, `block` | Chromium | nothing | nothing | nothing | -5.33 |
    | Code point, `block` | Firefox | nothing | hex box | hex box | -10 |
    | Code point, `block` | WebKit | nothing | nothing | box | -9.61 |
    | Code point, `swap` | Chromium | nothing | nothing | nothing | -5.33 |
    | Code point, `swap` | Firefox, WebKit | box | box | box | -10, -9.61 |
    | Code point, `optional` | Chromium, Firefox | nothing (Chromium) or box (Firefox), even with no delay; the icon never appears | same | same | permanent |
    | Code point, `optional` | WebKit | nothing | nothing | box | -7.55; in 1 of 2 runs the unsized element kept a box after the font arrived |
    | Blank fallback, `block` or `swap`, with a rule that loads it up front | all three | nothing | nothing | nothing | 0 (Firefox unsized: -10 at the early observation only) |
    | Blank fallback, without that rule | Firefox | nothing (`block`), box (`swap`) | box | nothing | -10 |

    Sized boxes stayed 24 by 24 px with 0 px neighbour shift in every row and engine. Height was 24 px and vertical shift was 0 px in every case. Firefox doesn't load a fallback face while the first face is still loading. A page rule that renders the blank font (`html::after { content: "\e88a"; font-family: SymbolsBlank; position: absolute; opacity: 0 }`) made it load up front. Declaring the blank face and the real face in one family didn't help Firefox. The blank font grows from 1,292 to 2,500 to 8,432 bytes for 8, 40, and 200 symbols.
  - **Reporting a failed load.** `FontFace.status` went from `loading` to `loaded` or `error` correctly in Chromium and Firefox. WebKit reported `error` for faces that were still loading, and `unloaded` after a failure.
  - **Animated fill.** With `transition: font-variation-settings` from `'FILL' 0, 'wght' 400` to `'FILL' 1, 'wght' 400`, every engine reported 1 `CSSTransition` per element with `transitionProperty` `font-variation-settings`. Glyph pixel counts for `home` at 96 px, with the transition paused at each point:

    | Point in the transition | 0% | 25% | 50% | 75% | 98% | 100% |
    | --- | --- | --- | --- | --- | --- | --- |
    | Chromium, Firefox, WebKit | 2,120 | 2,146 | 2,288 | 2,762 | 3,424 (Firefox, WebKit: 3,426) | 3,424 |

    The 50% frame matched a static `FILL` 0.5 rendering pixel for pixel in all three engines. `FILL` 0.99 renders the same as 1. Between the 98% frame and the end, 228 to 477 of 9,216 pixels change for `home`, `favorite`, and `settings` as the filled alternate replaces the interpolated glyph.
  - **Reduced motion.** `@media (prefers-reduced-motion: reduce) { .icon { transition: none } }` left 0 animations, and the first frame after the change matched static `FILL` 1, in all three engines.
  - **Accessible names**, from Playwright's `ariaSnapshot()` in all three engines, cross-checked against Chromium's own tree through `Accessibility.getFullAXTree`:

    | Button | Ligature | Code point |
    | --- | --- | --- |
    | Icon only, `aria-label="Go home"` | "Go home" | "Go home" |
    | "Save" text, icon `aria-hidden` | "Save" | "Save" |
    | "Save" text, icon not hidden | "home Save" | "U+E88A Save" |
    | "Save" text, `content: "\e88a" / ""`, not hidden | not applicable | "Save" |
    | Icon only, no label | not tested | "U+E88A"; with `/ ""`: no name |

    The `/ ""` form still drew the glyph in all three engines.
  - **Colour and forced colours.** About 0.9 of the glyph's pixels took the parent's red `color` in both methods and all three engines; the rest were anti-aliased edges. With `forcedColors: 'active'`, Chromium and Firefox drew the glyph in the forced text colour and it stayed visible. WebKit matched the media query but kept the author colour, still visible.
  - **Find and selection.** Ligature: `window.find('home')` returned `true`, and selecting the paragraph gave "Go home now". Code point: `false` and "Go now". All three engines agreed.
  - **No script.** With JavaScript off, the page drew the symbols. A JavaScript-on run differed by 0 pixels. The markup was unchanged after a custom element definition ran. Both methods need no script, and the code point method's markup carries only the name (`data-symbol="home"`).
  - **Finding names.** Sample sources: a `.svelte` file, a `.tsx` file, and an `.html` file with custom elements. They hold 15 names, plus 1 that comes from run-time data (`{#each items as item}<Symbol name={item.icon} />`). The strict scanner reads `icon=` on any tag and `name=` on `Symbol` and `m3-symbol` tags, including quoted literals inside an expression value. The loose scanner reads every quoted literal. Both keep only names in the font's list.

    | Scanner | Found | False positives | Missed |
    | --- | --- | --- | --- |
    | Strict | 12 of 15 | 0 | 2 names held in a variable (`check_circle`, `error`) and 1 built at run time (`['wifi', 'off'].join('_')`) |
    | Loose | 14 of 15 | 4 (`email` twice and `search` from `<input name>`, `wifi`) | the name built at run time |

    Neither can find the data-driven name; that needs the manual list.
  - **Vite build.** A plugin with `enforce: 'pre'` received the raw `.svelte` and `.tsx` source in `transform`, before compilation. It received `index.html` in `transformIndexHtml`. In `generateBundle` it read `this.getModuleIds()` (116 ids), subset the font, and emitted `symbols-[hash].woff2` (4,504 bytes, 12 names, `FILL` and `wght`) and `symbols-[hash].css` (746 bytes of code point rules) with `this.emitFile`.
  - **Vite dev server.** No plugin hook ran at server start. `transformIndexHtml` ran when `/` was requested. `transform` ran for each module as it was served or imported; `App.svelte` and `App.tsx` ran after `main.ts` was served. `generateBundle` never ran. In dev, the full name set isn't known at startup.
  - **Per-icon SVG files** from `@material-symbols/svg-400` 0.49.0 Outlined, outline plus `-fill` file, compressed one file at a time:

    | Symbols | Files | Raw bytes | Gzip | Brotli |
    | --- | --- | --- | --- | --- |
    | 8 | 16 | 4,720 | 3,433 | 3,065 |
    | 40 | 78 | 38,985 | 24,483 | 22,414 |
    | 200 | 388 | 187,907 | 118,640 | 108,943 |

    The package lacks 1 name of the 40-symbol set and 6 of the 200-symbol set, so those totals are slightly low. Each package holds one weight (`svg-100` to `svg-700` exist at 0.49.0) and one design per file, with no grade or optical size.

## Options and trade-offs

| | Subset of the variable font (code point, closure) | Per-icon image files with a crossfade |
| --- | --- | --- |
| 8 symbols on the wire | 2,844 bytes (`FILL`, `wght`); 7,560 (all four axes); plus a blank fallback of 1,724 bytes as base64 and 425 bytes of rules | 3,065 bytes brotli, in 16 files |
| 200 symbols | 69,832 bytes (`FILL`, `wght`); 240,028 (all four); plus 11,244 and 11,818 | 108,943 bytes brotli, in 388 files |
| Fill change | Real interpolation, measured in 3 engines; the filled alternate takes over at `FILL` 0.99 | A crossfade between two drawings (a Deviation) |
| Weight, grade, optical size | `wght` follows the Theme; `GRAD` and `opsz` cost about 2.7 to 3.4 times the bytes if kept | 1 weight per package; no grade or optical size |
| While loading or failed | Nothing visible, and 24 by 24 px kept, only with a sized box, the blank fallback loaded up front, and `block` or `swap` | Not measured |
| Build step | Subsetting, code point rules, and a blank font, all in JavaScript; a Vite `generateBundle` hook can emit them | Copying the files a scanner finds; the same scanner |
| Dev server | Must serve the full font or grow the subset; not tested | Can serve files on demand |

- Ligature addressing fails OD-04 on its own terms. It shows readable text under `swap` and `optional`, and under `block` after the block period or a failure. It needs either 2,032 glyphs for 8 symbols or a subset that loses the filled alternates. It puts the name into find-in-page, selections, and unhidden accessible names.
- `font-display: optional` fails for both methods on a first visit in Chromium and Firefox. The icon never appeared, even with no delay.

## Recommendation

- **Chosen option:** Subset of the variable font, under these conditions:
  - Address symbols by code point. The markup carries only the name, such as `data-symbol="home"`. A generated stylesheet writes the code point on a pseudo-element with empty alternative text: `content: "\e88a" / ""`. The icon element is `aria-hidden="true"`. Never put ligature text in the markup.
  - Subset by the code points with HarfBuzz's default layout closure. Keep GSUB so the `rclt` filled alternates survive; don't use `noLayoutClosure` or drop GSUB.
  - Keep `FILL` and `wght`, and pin `GRAD` and `opsz`, unless the Theme needs them. Keeping all four axes works but costs about 2.7 to 3.4 times the bytes.
  - Give the icon position a fixed box: `width: 1em; height: 1em; overflow: hidden`.
  - Use `font-display: block` (`swap` also passed). Never use `optional`.
  - Generate a blank fallback font with the same code points and 1 em advances. Inline it, list it second in `font-family`, and load it up front with a style rule so Firefox has it before the main font is late.
  - Find names with the strict scanner, plus a manual list for names held in variables, built at run time, or read from data.
- **Why it fits:**
  - It is the only option that animates the fill as the Material Reference describes, and it passed the transition and reduced-motion checks in all three engines.
  - With the conditions, nothing appeared in the icon position and the box stayed 24 by 24 px in every engine, phase, and failure tested. That meets CAP-072's "keeps its space" and removes the designers' main objection.
  - The control's name comes from the control in every tested case, which meets CAP-072's "keeps its accessible name".
  - It needs no script to show (CAP-049, CAP-071), and it carries only the symbols found (CAP-048) at 2,844 bytes for 8.
  - The build step is plain JavaScript, and a Vite plugin can do it with the module graph.
- **Rejected options:**
  - Per-icon image files with a crossfade: about the same size for 8 symbols (3,065 against 2,844 bytes) and about 1.6 times the bytes for 200 (108,943 against 69,832). It ships one weight and no optical size, and its fill change is a Deviation. Its advantage, no stray text, is matched by the conditions above.

## Downstream impact

- **ADRs to write or update:** none exist yet. Stage 3 should record symbol delivery, with every condition in the recommendation, in one ADR.
- **Tickets unblocked:** none
- **Work still held:**
  - CAP-072's "report it during development": `FontFace.status` is unreliable in WebKit, so Stage 3 must choose another detection method.
  - Dev-server behaviour of the Symbols step.
  - NFC-05 coverage for older browser versions.
- **Register entry closed:** OD-04, chosen option "Subset of the variable font".
- **Tickets to add or split:** none now. When Stage 4 plans, the Symbols scope includes:
  - the subsetter;
  - the code point stylesheet generator;
  - the blank fallback font generator;
  - the strict scanner and manual list;
  - one build-tool plugin per Launch Framework;
  - a dev-mode strategy.
- **Spec edits required:** Stage 2 should update BND-09:
  - outputs: add the code point stylesheet and the blank fallback font next to the prepared symbol set;
  - inputs: add the font's name-to-code-point map.
  - Risk 7 is retired for Vite's build only; the dev server and other build tools remain open.
  - CAP-023, CAP-048, CAP-049, and CAP-072 hold under the stated conditions. CAP-022 isn't affected.
- **Unproven:**
  - Browser versions older than the Playwright 1.64.1 engines, mobile browsers, Safari on Apple platforms, and real forced-colour modes. This includes support for `content: x / ""` within NFC-05's thirty-month window.
  - Native accessibility trees in Firefox and WebKit; only Playwright's computation and Chromium's tree were read. Screen reader output.
  - The Rounded and Sharp styles, `optional` with preload, caching across pages, and Google Fonts' `icon_names`.
  - The cause of the anti-aliasing difference in Firefox and WebKit, and whether the alternate's final step is visible to people.
  - A per-icon rule, instead of a page rule, to load the blank font up front.
  - Scanner recall on real applications. Whether `getModuleIds()` includes modules that tree shaking removes.
  - Subsetting by glyph id with harfbuzzjs to keep ligatures and alternates without the closure.
