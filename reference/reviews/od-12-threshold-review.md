# OD-12 Menu threshold review

Independent review of the 173-line set-aside threshold diff in PR #15 against `c454c6a` and current HEAD `8f0b951`, recorded on 2026-12-28 UTC. This review does not rule on OD-12, and `packages/core/css/components/menu.css` stays unchanged. The [Menu review](menu.md) continues to record the interim try lists and [MENU-06](menu.md#gaps-recorded-before-epic-n).

## Diff extraction and application

`gh pr view 15 --repo SkrOYC/ui-m3e-sdk --json body` was saved as JSON. The diff is the 173 lines inside the `diff` fence under "Set-aside threshold variant (OD-12)". The bytes were extracted with `json.load(...)["body"]`, split with `splitlines(keepends=True)`, taking the lines after the opening ` ```diff` fence through the line before the closing fence, joined as-is. The result is 25,675 bytes because it includes the final newline of the last diff line; dropping that newline gives `125a050e4c4b5840e0ffba78982f335493c18b4630da0ba54fb0c6afda85540d`. The extracted bytes have sha256 `f1426c0c1d4db9fd3e503ecd597bc019901c7a42805836d7c25c5eef0b0a6a2d`, matching the ticket.

On `c454c6a` the complete extraction passes `git apply --check` and applies cleanly. On `8f0b951` the full patch does not apply because `conformance/cases/menu/server.ts` changed around the fixture `placements` set and `reference/reviews/menu.md` changed. Both `edge-placement.test.ts` hunks apply with a 2-line offset and `fixture.css` with no offset. All five `packages/core/css/components/menu.css` hunks apply cleanly at a 131-line offset with no manual adaptation, landing the new `--ui-m3e-menu-roomier-block-size`, the two `scroll-roomier` try rules, and the reordered capped and seven-entry lists inside HEAD's existing anchored rules.

Measurements used two isolated checkouts. The reviewers tested the full extracted diff on `c454c6a` and only the `menu.css` changes on `8f0b951`. Both revisions also served the unpatched `menu.css` as the baseline, with matching fixture CSS files and fixture parameters in scratch only. The scratch fixture rendered the same band geometry at the inline-end and inline-start edges, custom row counts for popup heights, and optional CSS `zoom` on the root. Scripts-blocked contexts disabled JavaScript and activation waited for `data-ready`, `data-side`, and `opacity: 1`.

## Cases and environments

Engines were Playwright Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2. Every case ran on both revisions. Each engine and revision had 101 cases: 93 non-CSS-zoom cases plus 8 CSS `zoom` property cases. The framework was web except for four React/Svelte threshold spot checks. Viewport width was 360 CSS px unless a zoom emulation case scaled it. Viewport heights were 280, 320, 360, 480, 640, and 900 CSS px. Popup heights came from custom row counts (`48N + 16` CSS px: 64, 112, 160, 208, 304, 400, and 496 px) plus the default item list (321 CSS px). Every case compared scripts-blocked bounds and side against the activated Foundation Library placement, and recorded last-row scroll reachability; a separate check scrolled, bounded, and hovered every row in 15 representative cases per engine and revision.

Browser zoom was emulated by scaling the CSS viewport of a 480 × 360 physical window: 80% = 600 × 450, 100% = 480 × 360, 125% = 384 × 288, and 150% = 320 × 240, with a matching device scale factor. CSS `zoom` was a separate test: `zoom: 0.8`, `1.25`, or `1.5` on the root element at a fixed 360 × 360 CSS px viewport. CSS `zoom` on `body` and `main` at 1.5 reproduced the same result in a spot probe.

## Measurements

### Non-CSS-zoom matrix

Across all 93 non-CSS-zoom cases, the variant matched the activated placement on every case in Chromium 156, Firefox 157, and WebKit 27.2, on both `c454c6a` and `8f0b951`. The largest variant difference in any of x, y, width, or height was 0.50 CSS px; there were 0 side differences, 0 bounds differences over 1 CSS px, and 0 unreachable rows in the scroll check. The supplemental all-row check passed 15 of 15 cases in all three engines on both revisions: every row scrolled into view, stayed within the popup and viewport, received hover, and left popup bounds unchanged.

The baseline failed on side choice when the popup fit neither side, in proportion to each engine's try-list order. Counts below are mismatches against the activated placement, identical on `c454c6a` and `8f0b951`:

| Category | Cases | Chromium baseline | Firefox baseline | WebKit baseline | Variant all engines |
| --- | --- | --- | --- | --- | --- |
| Threshold neither-side (incl. outer points) | 32 | 21 | 11 | 21 | 0 |
| Threshold direction (RTL) | 9 | 6 | 3 | 6 | 0 |
| Threshold inline start, both directions | 6 | 4 | 2 | 4 | 0 |
| Fitting short popups | 9 | 0 | 0 | 0 | 0 |
| Popup taller than viewport | 6 | 4 | 1 | 4 | 0 |
| PR #15 default 360 × 360 band | 6 | 3 | 3 | 3 | 0 |
| Browser zoom 80–150% | 17 | 10 | 5 | 10 | 0 |
| Browser zoom RTL | 4 | 4 | 0 | 4 | 0 |
| React/Svelte threshold spot checks | 4 | 2 | 2 | 2 | 0 |
| **Total non-CSS-zoom** | **93** | **54** | **27** | **54** | **0** |

Fitting popups (rows 1, 2, 4, and 6 at heights 64–304 CSS px across heights 280–900) matched in both baseline and variant. Popup-over-viewport cases (`rows=8` at 360 × 280 and `rows=10` at 360 × 360) also matched the activated placement with the variant; the baseline's five-try engines opened them above at the wrong side while Firefox's seven-try list differed on one case.

### Threshold boundary across viewport heights

At each viewport height the activated Foundation Library placement switched from below to above when the invoker passed `y = (H − 48) / 2`, with the tie at that y taking the bottom side. The variant matched the activated side, y, height, and bounds at `y_eq − 1`, `y_eq`, and `y_eq + 1` on all six heights in all three engines. The five-try baseline (Chromium and WebKit) chose above at `y_eq − 1` and `y_eq`; Firefox's seven-try baseline chose below at `y_eq + 1`. At the tie:

| Viewport | `y_eq` | Activated (all engines) | Variant (all engines) | Baseline Chromium/WebKit | Baseline Firefox |
| --- | --- | --- | --- | --- | --- |
| 360 × 280 | 116 | bottom, y = 168, h = 104 | bottom, y = 168, h = 104 | top, y = 8, h = 104 | bottom, y = 168, h = 104 |
| 360 × 320 | 136 | bottom, y = 188, h = 124 | bottom, y = 188, h = 124 | top, y = 8, h = 124 | bottom, y = 188, h = 124 |
| 360 × 360 | 156 | bottom, y = 208, h = 144 | bottom, y = 208, h = 144 | top, y = 8, h = 144 | bottom, y = 208, h = 144 |
| 360 × 480 | 216 | bottom, y = 268, h = 204 | bottom, y = 268, h = 204 | top, y = 8, h = 204 | bottom, y = 268, h = 204 |
| 360 × 640 | 296 | bottom, y = 348, h = 284 | bottom, y = 348, h = 284 | top, y = 8, h = 284 | bottom, y = 348, h = 284 |
| 360 × 900 | 426 | bottom, y = 478, h = 414 | bottom, y = 478, h = 414 | top, y = 8, h = 414 | bottom, y = 478, h = 414 |

At `y_eq − 1` the activated and variant height was one CSS px larger than at the tie (for example 145 px at 360 × 360), still bottom; at `y_eq + 1` both were one CSS px larger at the top (`y = 8`, 145 px at 360 × 360).

Inline orientation did not change the block result. At 360 × 360 across `y = 155, 156, 157`, both directions, and both inline corners, the variant matched the activated x coordinate exactly: 240 at the inline-end corner in LTR, 8 in RTL, 12 at the inline-start corner in LTR, and 236 in RTL. The side/y/height pattern was identical to the table above. The React and Svelte spot checks matched web components at `y = 155` and `y = 157`.

The default-item band geometry at 360 × 360 reproduced the PR #15 numbers. In Chromium with HEAD's wider default fixture (width 165.6 CSS px; `c454c6a` measured 149.4 px, with the same y, height, and side), the variant moved the popup from the baseline's top side to the activated bottom side at `y = 100` (baseline top y = 8, h = 88; variant and activated bottom y = 152, h = 200) and `y = 130` (baseline top y = 8, h = 118; variant and activated bottom y = 182, h = 170); at `y = 160` and `y = 200` variant and activated were top y = 8, h = 148 and 188, while Firefox's baseline stayed bottom at those two points (y = 212, h = 140 and y = 252, h = 100). RTL matched the same side and y with x = 8.

### Browser zoom levels

Browser-zoom emulation matched the activated placement on all 21 cases in all three engines with the variant. The baseline failed 14 of 21 in Chromium and WebKit and 5 of 21 in Firefox. The boundary stayed at `y_eq = (H − 48) / 2` at every zoom level, with the popup below the trigger at the tie. Its height and position varied with the CSS viewport.

| Browser zoom | CSS viewport | `y_eq` | Activated and variant at tie | Activated and variant at `y_eq + 1` | Baseline mismatches (Chromium / Firefox / WebKit) |
| --- | --- | --- | --- | --- | --- |
| 80% | 600 × 450 | 201 | bottom, y = 253, h = 189 | top, y = 7.5, h = 190 | 3/5 · 1/5 · 3/5 |
| 100% | 480 × 360 | 156 | bottom, y = 208, h = 144 | top, y = 8, h = 145 | 4/6 · 2/6 · 4/6 |
| 125% | 384 × 288 | 120 | bottom, y = 172, h = 108 | top, y = 8, h = 109 | 4/5 · 1/5 · 4/5 |
| 150% | 320 × 240 | 96 | bottom, y = 148, h = 84 | top, y = 8, h = 85 | 3/5 · 1/5 · 3/5 |

### CSS `zoom` property regression

Applying `zoom` as a CSS property at a fixed 360 × 360 viewport produced pre-existing offsets in both baseline and variant: at 125% and 150%, x differed by 1.5–4.5 CSS px and height by 2–4 CSS px from the activated placement, and the variant's side matched the activated side in 6 of 8 cases in Chromium and WebKit and 6 of 8 in Firefox, against 5 of 8, 6 of 8, and 5 of 8 for the baseline.

It also exposed one new variant regression in all three engines. At `zoom: 1.5`, `y = 60`, and four rows (208 CSS px natural height), the baseline scripts-blocked popup kept the viewport-sized height (180 CSS px before activation and 184 CSS px after activation) at y = 168, while the variant's `scroll-roomier` try produced the full 312 CSS px natural height at y = 168. The popup ended at y = 480 in a 360 CSS px viewport, and the last row's box sat at y = 396, outside the viewport, so the reachability check failed. The baseline and activated states both kept every row reachable. The regression reproduced with CSS `zoom` on the root, `body`, and `main` in a Chromium spot probe. At `zoom: 1.25`, `y = 100`, Chromium and WebKit chose the top side in both baseline and variant (y = 10, h = 110). Firefox chose the bottom in the baseline and the top in the variant. The activated popup was below the trigger at y = 190, h = 162. At `y = 80` the variant fixed the baseline's wrong top side.

## Regressions and limits

- No regression in the 93 non-CSS-zoom cases: the variant matches all activated placements within 0.50 CSS px and keeps every row reachable.
- New CSS `zoom: 1.5` overflow regression: the variant makes the popup 312 CSS px tall at y = 168 in a 360 CSS px viewport (bottom 480), leaving the last row outside the viewport and unreachable, while the baseline and activated states stay inside at 180–184 CSS px.
- CSS `zoom: 1.25` at y = 100 is a side mismatch in all three engines with the variant and in Chromium and WebKit with the baseline.
- The variant itself still has no committed fixture/test/baseline update. The measurements on `8f0b951` used only the `menu.css` changes. The full patch requires manual changes to `server.ts` and `menu.md`. The PR's band fixture adds no picture baselines.
- Default-item width differs between `c454c6a` and HEAD (Chromium 149.4 vs 165.6 CSS px; Firefox 151.0 vs 169.1; WebKit 151.0 vs 169.1), while side, y, and height are unchanged; this is unrelated to the threshold diff and the variant matches each revision's activated placement.

## Recommendation

**Keep the interim `c454c6a` try lists; do not adopt this diff into `packages/core/css/components/menu.css` as-is.** The variant is a clear improvement for ordinary placement and browser zoom (0 mismatches across all 93 non-CSS-zoom cases on both revisions and all three engines, versus 54/27/54 baseline mismatches), but it introduces a measured viewport overflow and unreachable-row regression under CSS `zoom: 1.5` and does not resolve CSS `zoom: 1.25` placement. If the owner rules CSS `zoom` out of scope, or a revised variant caps the `scroll-roomier` tries (for example with an available-size cap alongside its minimum size) and re-checks `zoom: 1.25`/`1.5`, the non-zoom evidence supports adoption. Until then the known neither-side-fits limit stays recorded under MENU-06 and ADR-0006.

## Carried MEW-K001 Menu placement obligation chain

These obligations stay open for the owner's ruling on OD-12 before EPIC-R (N4, N7); this review does not edit `.constitution` or close them.

| Obligation | What this review shows | What remains for the owner / EPIC-R |
| --- | --- | --- |
| `MEW-K001` | The archived [MEW-K001 evidence](../../.constitution/evidence/MEW-K001/summary.md) and [manifest](../../.constitution/evidence/MEW-K001/manifest.yaml) cover the 280 × 280 corner matrix and the 360 × 640/900 anchored path; the baseline still reproduces its named neither-side-fits limit at 280–900 CSS px heights, both directions, and both inline corners. The variant fixes all 93 non-CSS-zoom measured cases on both revisions but adds the CSS `zoom` regression above. | Rule OD-12 adopt-or-keep. If keep, retain the MENU-06/ADR-0006 known-limit wording; if adopt, apply a revised capped variant, commit the band fixture/tests and record the CSS zoom result before EPIC-R. |
| `EPIC-F#follow-up:20e8d8b8727f` | The outstanding MEW-F005 placement observation is reproduced by the baseline on both `c454c6a` and HEAD for popups fitting on neither side across six viewport heights, seven popup heights, both directions, and browser zoom 80–150%; the variant removes those mismatches but not the CSS `zoom` regression. | Record the owner's OD-12 disposition and either adopt the fixed variant or retire this observation with the MENU-06 limit recorded, before First Tier Release readiness in MEW-H004 / EPIC-R. |
| `EPIC-J#follow-up:8608ecf782eb` | Carry MEW-F005 and the EPIC-F follow-up; the existing 280 × 280 scripts-blocked, both-directions, all-framework acceptance evidence remains as recorded in MEW-K001, and this review found no fitting-case regression at height 280 (the variant matches the activated placement for fitting and tall popups there). Pictures were not rerun. | Keep the 280 × 280 acceptance chain linked to MEW-K001; when the owner rules OD-12, confirm the chosen stylesheet preserves that 280 × 280 acceptance and record the closure or carried limit before EPIC-R. |
| `EPIC-K#follow-up:f70cdde52b38` | The PR #15 diff extraction was verified at sha256 `f1426c0c1d4db9fd3e503ecd597bc019901c7a42805836d7c25c5eef0b0a6a2d`; its `menu.css` hunk applies cleanly to current HEAD, and the independent measurements above cover viewport heights, popup heights, directions, and both browser zoom and CSS `zoom` levels on `c454c6a` and HEAD. | The owner can now rule on OD-12. If the ruling adopts, apply the ruled variant (with the CSS zoom fix) to `packages/core/css/components/menu.css` and close the obligation with evidence; if the ruling keeps the interim lists, record the kept interim in the [Menu review](menu.md) and retire this review obligation before EPIC-R. |

## Check commands

The measurements were run from the scratch worktrees with Playwright 1.64.1 and the existing browser cache; the review checks in the lane are `pnpm lint` and `pnpm format:check` under the build lock. The full conformance suite and picture baselines were not rerun for this report.
