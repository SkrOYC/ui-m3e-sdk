# First Tier readiness package

This is the MEW-P003 decision aid for the nine First Tier Component Families. It consolidates coverage, outstanding proof, logical-corner evidence, Deviations, browser workarounds, and B9 reference measurements. It does not approve or promote a family: the MEW-P003 acceptance leaves final approval to the later promotion step, and MEW-R001 must bind that approval to the verified candidate. [MEW-P003 acceptance](../../.constitution/tasks/epics/EPIC-P-first-tier-readiness-and-b9.yaml#L75-L78) · [MEW-R001 promotion acceptance](../../.constitution/tasks/epics/EPIC-R-first-tier-promotion-and-release.yaml#L63-L69)

Assembled on 2026-12-16 against revision `27c42d0` (`chore: update MEW-P001 evidence for the readiness failure fix`). Links resolve relative to this file in the EPIC-P worktree.

## Package map

- [Per-family coverage](coverage.md): current dispositions, open and closed gap IDs, evidence, and known ambiguities for all nine families.
- [Owner review checklists](owner-checklists.md): blank appearance, motion, keyboard, and screen-reader checklists with fixture, Material reference, and conformance pointers.
- [B9 reference measurements](b9/README.md): workloads and method; [results](b9/results.md); [download weight](b9/download-weight.md); [adapter source lines](b9/adapter-source-lines.md); machine-readable [run 1](b9/run-1.json) and [run 2](b9/run-2.json), plus [download-weight.json](b9/download-weight.json).

## Status Table

Every First Tier description is still `preview`; these statuses were checked in the descriptions rather than inferred from the reviews. The generated site Status Table renders Button and Icon Button in one combined Button row, so this readiness table lists all nine families explicitly. [renderStatusTable](../../tools/docs/reference.ts#L126-L147) · [generated status.md](../../tools/docs/generate.ts#L150-L151)

| Component Family | Current status | Description source | Coverage record |
| --- | --- | --- | --- |
| Adaptive Navigation | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/navigation/description.ts#L134) | [adaptive-navigation.md](../reviews/adaptive-navigation.md) |
| Button | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/button/description.ts#L97) | [button.md](../reviews/button.md) |
| Card | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/card/description.ts#L74) | [card.md](../reviews/card.md) |
| Dialog | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/dialog/description.ts#L105) | [dialog.md](../reviews/dialog.md) |
| Icon Button | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/icon-button/description.ts#L102) | [icon-button.md](../reviews/icon-button.md) |
| Loading Indicator | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/loading-indicator/description.ts#L61) | [loading-indicator.md](../reviews/loading-indicator.md) |
| Menu | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/menu/description.ts#L98) | [menu.md](../reviews/menu.md) |
| Switch | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/switch/description.ts#L77) | [switch.md](../reviews/switch.md) |
| Text Field | `preview` | [`status: "preview"`](../../packages/core/src/descriptions/text-field/description.ts#L133) | [text-field.md](../reviews/text-field.md) |

Naming note: the review family is Adaptive Navigation, while its public description name and package/conformance paths use `navigation`; this package treats them as the same family. [description name](../../packages/core/src/descriptions/navigation/description.ts#L130) · [review title](../reviews/adaptive-navigation.md#L1)

A family stays in preview while required coverage is missing or unverified, and the owner reviews the evidence before promotion. [Review rule](../../.constitution/tech-spec/guidelines.md#L161)

## Cold-start findings

- MENU-10, BUTTON-05, and SWITCH-06 are closed as fixture-readiness gaps by MEW-P001: the cause was dependency-optimization start-up ordering. The `55e0b89` evidence recorded three cold Chromium runs of the affected files with 68 passes each and 204 passes across Chromium, Firefox, and WebKit; milestone-review follow-up commit `fa5b487` makes `/fixtures/harness-ready` report scan or optimizer failure rather than a false ready, with forced failures answering 500 and the focused files passing 68 of 68 from a cold cache. [Failure classification](../../.constitution/evidence/MEW-P001/observations.md#L7-L8) · [After the fix](../../.constitution/evidence/MEW-P001/observations.md#L16-L21) · [Failure-reporting follow-up](../../.constitution/evidence/MEW-P001/observations.md#L27-L29)
- The full cold three-browser run was measured before the failure-reporting follow-up, at `55e0b89`, and recorded 2216 passed, 24 skipped, and 1 failed. The original failures did not reproduce locally, so this remains a demonstrated readiness-gap repair rather than a locally observed failing-before, passing-after pair. [Commit and environment](../../.constitution/evidence/MEW-P001/observations.md#L3) · [Before the fix](../../.constitution/evidence/MEW-P001/observations.md#L12) · [Limits](../../.constitution/evidence/MEW-P001/observations.md#L25)
- Outstanding flake to track: in the full cold run under load, the WebKit React Dialog touch gate at [`release-gates.test.ts:45`](../../conformance/cases/dialog/release-gates.test.ts#L45) missed touch at density 0; the file then passed 50 of 50 in an isolated WebKit repeat. [Flake record](../../.constitution/evidence/MEW-P001/observations.md#L20)

## Deviations and upstream workarounds

- Active Deviation: DIALOG-04 keeps ordinary user-initiated modal tasks on `dialog` and reserves `alertdialog` for urgent alerts because CAP-056 gives accessibility precedence. [Deviation registry](../deviations.json#L4-L11) · [Alert semantics](../reviews/dialog.md#L23-L31)
- The old Switch Enter-key proposal is not an approved Deviation; the registry has no Switch entry and the M8 ruling supersedes the proposal. [Switch review](../reviews/switch.md#L44) · [Deviation registry](../deviations.json)
- OD-10's interim Menu fallback applies where anchor positioning or `anchor-scope` is unavailable: the generated stylesheet uses the invoker-relative rule and, below the compact width range with a viewport at most 320 CSS px tall, a fixed compact fallback whose height cap has no pinned source. [Generated fallback](../../packages/core/css/components/menu.generated.css#L39-L62) · [OD-10](../../.constitution/reports/open-decisions.yaml#L306-L346)
- OD-11's interim Chromium workaround sets `position-try: none !important` on popover Menu content to avoid the Chromium 156 renderer crash; the cost is that an activated Menu needing a flip under reduced motion leaves the Foundation Library's anchoring mode for scripted placement, which can lag a frame while scrolling, although it still flips. [Popover reset](../../packages/core/css/components/menu.css#L244-L250) · [OD-11](../../.constitution/reports/open-decisions.yaml#L347-L379)
- EPIC-K records that Firefox 157 resolves `justify-self: self-start` against the parent's direction when `dir` is set only on a parent of an anchored element. The current Menu inline position uses `anchor(self-start)` insets and margins rather than `justify-self`, and the opposite-direction subtree regression case compares bounds within 1 CSS px. [Firefox follow-up](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L112) · [Anchor insets](../../packages/core/css/components/menu.css#L261-L269) · [Subtree direction case](../../conformance/cases/menu/edge-placement.test.ts#L286-L318)
- EPIC-K leaves the Chromium report and Firefox report consideration as upstream follow-ups; the Menu review explicitly says the Chromium bug is not reported upstream. [Chromium follow-up](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L111) · [Firefox follow-up](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L112) · [Menu review note](../reviews/menu.md#L49)

## Logical corner table

| Case | Readiness state | Sources |
| --- | --- | --- |
| Menu | Implemented and locally verified in both inline directions. The row styles use the four logical corner longhands, and the direction-dependent active-submenu adjoining corner and submenu side are exercised in LTR and RTL. The EPIC-N evidence records logical corner coverage and a passing final Menu suite. | [`border-start-start-radius`](../../packages/core/css/components/menu.css#L421-L433) · [LTR and RTL submenu case](../../conformance/cases/menu/expressive.test.ts#L177-L205) · [logical corner changes](../../.constitution/evidence/MEW-N001/summary.md#L5-L7) |
| Filled Text Field | Implemented and locally verified in both inline directions. The filled container uses the four logical corner longhands, and the unchanged conformance case reads `4px, 4px, 0px, 0px` through logical properties in LTR and RTL. | [`border-start-start-radius`](../../packages/core/css/components/text-field.css#L321-L351) · [LTR and RTL readings](../../conformance/cases/text-field/expressive.test.ts#L146-L165) · [review obligation](../reviews/text-field.md#L61) |
| Modal rail | Applicable and locally verified: the modal rail is in scope, its stylesheet uses logical corner longhands for the free edge, and the modal case checks mirrored 16 px and 0 px corners in both directions across the Launch Frameworks. | [modal rail scope ruling](../../.constitution/reports/open-decisions.yaml#L304-L305) · [`border-start-start-radius`](../../packages/core/css/components/navigation.css#L358-L366) · [modal corner case](../../conformance/cases/navigation/expressive.test.ts#L169-L224) · [mirrored free corners](../../.constitution/evidence/MEW-N003/summary.md#L5) |

MEW-P004 delivers the filled Text Field conversion; the review citation above records the obligation it closes. [MEW-P004](../../.constitution/tasks/epics/EPIC-P-first-tier-readiness-and-b9.yaml#L84-L105)

## B9 summary

The B9 files are reference observations, not thresholds. The responsiveness and motion runs were recorded at revision `328a70f26a1a4678f3aea9b0a1477345c7d04054` on 2026-12-16, with the frame-ordered B9 harness uncommitted in the working tree, and the reference tables were regenerated from those two runs. The download weight and adapter source lines were recorded earlier at `87c342a53bf8c13d677c0dc1bb7f6bf82b69d654` and kept, because no file under `packages/` changed between the two revisions. The host was an AMD Ryzen 7 PRO 4750U with 16 logical processors, 29 GiB of memory, Linux 7.3.8 x86_64, and Chromium 156.0.8078.4; the browser used a 1000 × 800 CSS px viewport and ten measured iterations after one warm-up. Every measured Button sample started with the press-motion attribute absent and records the component `paint` callback executing before the observer `readFrame` callback in the same first frame. Each run started below a 1-minute load average of 4; run 1 ended at 4.52 and run 2 ended at 3.73. [B9 method](b9/README.md#L37-L53) · [results environment](b9/results.md#L3-L21)

| Reference | Short summary | Sources |
| --- | --- | --- |
| Download weight | Core is 6.88 kB, `core/css/index.css` is 62.41 kB, React is 4.46 kB, Svelte source is 14.61 kB, Web is 12.17 kB, and Testing is 156.72 kB, all minified and brotlied under each size-limit entry's configuration. | [core entries](b9/download-weight.md#L7-L37) · [adapter and package entries](b9/download-weight.md#L38-L72) |
| Adapter source lines | React 1,629 lines in 11 files, Svelte 1,303 in 25, Web 4,353 in 27. | [adapter totals](b9/adapter-source-lines.md#L13-L17) |
| Discrete action | Button-press input-to-effect medians across adapters were 19.4–29.1 ms in run 1 and 25.4–28.8 ms in run 2; these frame-ordered values are not like-for-like with the superseded observer-lagged Button runs in git history. | [input latency rows](b9/results.md#L29-L40) |
| Composed interaction | Menu open+move+select step-sum medians across adapters were 82.5–83.8 ms in run 1 and 79.4–83.3 ms in run 2; open-to-selection elapsed medians were 281.6–286.9 ms and 282.4–292.3 ms. | [composed Menu rows](b9/results.md#L50-L52) |
| Sustained motion | Loading Indicator interval medians were 16.7 ms in every row, with zero long frames in either run. | [sustained motion rows](b9/results.md#L54-L65) · [comparability note](b9/results.md#L67-L69) |

## Outstanding proof and prerequisites

- Operator prerequisite: a Release is built and published only from GitHub Actions, and a family's status changes to released only in a commit that names the passing run, the completed family coverage review, and the owner's approval of appearance and motion. [Repository rule](../../CLAUDE.md#L14) · [Verification rule](../../.constitution/tech-spec/guidelines.md#L151)
- NFC-01 requires full applicable Release Gate coverage with approved Deviations and a person's review of appearance, motion, keyboard use, and screen-reader use; the blank checklists are inputs to that review, not evidence of completion. [NFC-01 meter](../../.constitution/product/constraints.yaml#L4-L10) · [owner checklists](owner-checklists.md)
- NFC-05 covers current and oldest supported Chrome, Edge, Firefox, and Safari on desktop and mobile within the 30-month window. OD-06 remains open for the measured route and uncovered cases, while EPIC-Q owns the browser-verification matrix, including the Firefox floor, desktop Safari, the Loading Indicator no-`@scope` case, and the Menu no-anchor fallback. [NFC-05](../../.constitution/product/constraints.yaml#L38-L46) · [OD-06](../../.constitution/reports/open-decisions.yaml#L173-L206) · [MEW-Q001](../../.constitution/tasks/epics/EPIC-Q-first-tier-supported-browser-verification.yaml#L35-L42)
- Family-specific outstanding proof is consolidated in [coverage.md](coverage.md): Menu ripple, placement, and scrollbar evidence; optional Navigation cases; Button text zoom and rapid-input curve evidence; Dialog and Text Field screen-reader sessions; Loading Indicator native browser coverage; and the ambiguous hosted confirmation for the final Card disclosure pictures.
- The reference-typeface question is still audit H-01: official examples bake much of their lettering into artwork, the vision and guide describe different reference faces, and deterministic fixture fonts are implementation choices. Owners should account for that open Stage 1 question when judging appearance. [Audit H-01](../../.constitution/reports/audit-2026-12-02-221742-material-3-expressive.md#L49-L53) · [Button review typeface note](../reviews/button.md#L13)
- EPIC-K also recorded unrelated gate instability to watch before promotion: four Chromium Text Field density-picture failures with tiny RGBA differences and two Firefox `tests/web-fill.test.ts` timeouts under very high host load, with no explicit replacement route. These are reliability watch items, not verified family failures. [EPIC-K gate follow-up](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L115)
- OD-10 is a pending owner ruling on the generated compact Menu fallback and its known compact-viewport jump; it waits on MEW-Q001 native results. [OD-10](../../.constitution/reports/open-decisions.yaml#L306-L346)
- OD-11 is a pending owner ruling on keeping the popover `position-try` reset despite the reduced-motion flip trade-off and blocked consumer override; it waits on a Chromium report and owner judgment. [OD-11](../../.constitution/reports/open-decisions.yaml#L347-L379)
- OD-12 is a pending owner ruling on whether to adopt the independently unreviewed threshold variant that matches the Foundation Library's roomier-side choice when an initially open Menu fits on neither side. [OD-12](../../.constitution/reports/open-decisions.yaml#L380-L414)
- EPIC-K also leaves unmeasured Menu edge placement under transformed or contained ancestors, vertical writing modes, and more viewport/popup heights, plus a consumer-minifier check for the empty Loading Indicator custom-property value. [Unmeasured Menu cases](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L114) · [minifier check](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L110)

## Record quality notes

- Use [first-tier-gap-summary.md](../reviews/first-tier-gap-summary.md) as the original gap inventory, not as the current disposition source. EPIC-K recorded its MENU-06 and LOADING-INDICATOR-03 rows as stale, and its rows still describe several pre-EPIC-N/O states even though some rows now contain later text. [EPIC-K staleness follow-up](../../.constitution/tasks/completed/EPIC-K-confirmed-expressive-repairs.yaml#L108) · [critical-path record](../../.constitution/tasks/critical-path.md#L72) · [example stale MENU-01 row](../reviews/first-tier-gap-summary.md#L23)
- This package does not edit `reference/reviews/`; current states here cite the family reviews, conformance files, evidence, and constitution records directly.
