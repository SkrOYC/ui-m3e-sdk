# First Tier Supported-Browser Verification

- **Date:** `2026-12-28` (UTC run timestamp `2026-12-29T00:46:40Z`–`00:48:01Z`)
- **Ticket:** `MEW-Q001` (`EPIC-Q`)
- **Verification revision:** `ee483cc2a962b4876210993ec1d9518ff192f366`
- **Workflow:** `.github/workflows/browser-verification.yml` (`First Tier browser verification`)
- **GitHub Actions run:** [`52419641608`](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608) (`conclusion: success`)
- **NFC-05 30-month window:** `2024-06-28` to `2026-12-28`
- **Promotion status:** **Hold `EPIC-R` (Release).** All 36 hosted checks (12 per browser across Safari 27.2, Firefox 128.0, and Microsoft Edge 158.0.4370.45) passed, including both CSS-fallback proofs on the Firefox 128.0 floor. Uncovered `NFC-05` matrix entries—including Safari 17.6–18.x (`OD-10`), oldest desktop Chrome/Edge, all mobile browsers, and hosted picture comparisons—remain open and routed to Stage 3 and the project owner (`OD-06`, `OD-10`).

## 1. Verified Hosted Runs & Exact Identities

All three jobs ran against the repository's Vite fixture server (`VITE v8.4.3`, `http://127.0.0.1:4173/`) via `bun run --no-env-file conformance/cloud/run.ts <browser>` at commit `ee483cc2a962b4876210993ec1d9518ff192f366`.

| Target | Job & Artifact | Runner Image & OS | Browser Identity | WebDriver Identity | Result |
| --- | --- | --- | --- | --- | --- |
| Desktop Safari (current) | [`safari` (`162152008941`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152008941) / `browser-verification-safari` | `macos-26` (`macos26 / 20261215.0569.1`), macOS `26.7.3` (`25G342`) | `Safari 27.2` (negotiated: `Safari 27.2 on macOS`) | `safaridriver` `Included with Safari 27.2 (21625.2.8.18.4)` | **12/12 PASS** |
| Desktop Firefox (oldest required floor) | [`firefox` (`162152009297`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009297) / `browser-verification-firefox` | `ubuntu-24.04` (`ubuntu24 / 20261129.29.1`), `Ubuntu 24.04.5 LTS` | `Mozilla Firefox 128.0` (negotiated: `firefox 128.0 on linux`, SHA-256 `dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d`) | `geckodriver 0.37.1 (300705c65d1b 2026-07-17 09:25 +0000)` (SHA-256 `e815130ea95983e162ae91843b48d3a3ce991735635fce83a647afde21e09f7e`) | **12/12 PASS** |
| Desktop Microsoft Edge (current) | [`edge` (`162152009515`)](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608/job/162152009515) / `browser-verification-edge` | `ubuntu-24.04` (`ubuntu24 / 20261129.29.1`), `Ubuntu 24.04.5 LTS` | `Microsoft Edge 158.0.4370.45` (negotiated: `MicrosoftEdge 158.0.4370.45 on linux`) | `Microsoft Edge WebDriver 158.0.4370.45 (b68f961247905cbca598f78f879145c09aacc1cf)` | **12/12 PASS** |

### Firefox Floor Derivation

On `2026-12-28`, the 30-month `NFC-05` window begins on `2024-06-28`. Per Mozilla release history (`https://product-details.mozilla.org/1.0/firefox.json`):

- Firefox `127.0` (`2024-06-11`), `127.0.1` (`2024-06-19`), and `127.0.2` (`2024-06-25`) fall before `2024-06-28`.
- **Firefox `128.0`** (released `2024-07-09`) is the oldest mainline Firefox release on or after `2024-06-28`.
- Official archive checksum (`https://archive.mozilla.org/pub/firefox/releases/128.0/SHA256SUMS` for `linux-x86_64/en-US/firefox-128.0.tar.bz2`): `dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d`, verified in-job (`firefox-128.0.tar.bz2: OK`).

### Exact `280 × 280` CSS Viewport Enforcement

During initial verification (run `52418572447` on `e7a6149`), top-level W3C WebDriver `setWindowRect` was clamped by browser minimum-width policies to `450 × 280` in Firefox `128.0` and `336 × 280` in Safari `27.2`. Commit `296c4e8` replaced top-level window resizing with a same-origin `/__viewport__?width=280&height=280&src=...` iframe host on `conformance/cloud/script-block-proxy.ts` paired with W3C WebDriver `switchToFrame(0)`. In run `52419641608`, all three browsers measured `280x280` inside the script-blocked Menu document.

## 2. Check Results & Feature-Fallback Proof

Each job ran 12 checks across all three Launch Frameworks (`svelte`, `react`, `web`):

1. **Button accessibility and touch target** (3 checks): PASS on Safari 27.2, Firefox 128.0, Edge 158.0.4370.45.
2. **Loading Indicator server equivalence and nearest-region reduced motion** (3 checks):
   - Safari 27.2: PASS (`CSS @scope supported`)
   - **Firefox 128.0**: **PASS (`CSS @scope unavailable`)** — proves nearest-region reduced motion in `svelte`, `react`, and `web` without `@scope`.
   - Edge 158.0.4370.45: PASS (`CSS @scope supported`)
3. **Initially open edge Menu with page scripts blocked at `280 × 280` CSS px in `ltr` and `rtl`** (6 checks):
   - Safari 27.2: PASS in `ltr` and `rtl` (`280x280, CSS anchor-scope supported`)
   - **Firefox 128.0**: **PASS in `ltr` and `rtl` (`280x280, CSS anchor-scope unavailable`)** — proves the generated compact fallback keeps all 6 menu actions reachable in both inline directions across `svelte`, `react`, and `web` without CSS anchor positioning or `anchor-scope`.
   - Edge 158.0.4370.45: PASS in `ltr` and `rtl` (`280x280, CSS anchor-scope supported`)

## 3. Native Menu Fallback Results for `OD-10`

`OD-10` tracks how an initially open Menu is placed before activation with scripts blocked in supported browsers lacking CSS anchor positioning and `anchor-scope` (`Chrome`/`Edge` 125–130, `Firefox` 127–146, `Safari` 17.6–18.x).

| Engine Group (No `anchor-scope`) | Native Verification Status | Evidence & Notes |
| --- | --- | --- |
| **Firefox 127–146** (floor `128.0`) | **Verified natively on GitHub Actions** | Run `52419641608`, job `162152009297`: `CSS anchor-scope unavailable`, 6/6 Menu checks PASS at `280 × 280` in `ltr` and `rtl` across `svelte`, `react`, `web`. |
| **Chromium / Chrome / Edge 125–130** | **Partially verified (local Chromium 125 only)** | Local `conformance:oldest` (`MEW-K001`, `conformance/cases/menu/no-anchor.test.ts` and `edge-placement.test.ts`) verified Chromium 125. Native desktop Chrome 126–130 and Edge 126–130 on GitHub Actions remain **uncovered**. |
| **Safari 17.6–18.x** | **Uncovered (holds promotion)** | No GitHub-hosted macOS runner image provides Safari `17.6` (released `2024-07-29`) through `18.x`. Routed to the owner under `OD-10` and `OD-06`. |

## 4. Full `NFC-05` Matrix & Uncovered Gaps

Every uncovered `NFC-05` matrix entry remains explicitly open and routed to Stage 3 and the project owner (`OD-06`, `OD-10`), holding `EPIC-R` (Release):

| Platform | Browser | Version Tier | Status | Coverage Source / Routing |
| --- | --- | --- | --- | --- |
| Desktop | Safari | Current (`27.2`) | **Verified (WebDriver subset)** | Hosted run `52419641608` (`macos-26`). Picture comparisons and full Release Gate suites remain uncovered on native Safari (`OD-06`). |
| Desktop | Safari | Oldest in 30-month window (`17.6`, `2024-07-29`) | **Uncovered** | Unavailable on GitHub-hosted macOS runners; also required for `OD-10` (`anchor-scope` absent). Routed to Stage 3 & owner (`OD-06`, `OD-10`). |
| Desktop | Firefox | Oldest in 30-month window (`128.0`, `2024-07-09`) | **Verified (WebDriver subset + both CSS fallbacks)** | Hosted run `52419641608` (`ubuntu-24.04`). Picture comparisons and full Release Gate suites remain uncovered on native Firefox 128.0 (`OD-06`). |
| Desktop | Firefox | Current (`162.0.2`) | **Uncovered on GitHub Actions** | Covered locally via Playwright Firefox (`pnpm test`), not yet on `browser-verification.yml`. Routed to Stage 3 (`OD-06`). |
| Desktop | Firefox | ESR (`115.47.0esr` / `153.9.0esr`) | **Open scope question** | Mainline `128.0` is verified; whether ESR tracks fall under `NFC-05` remains open for Stage 1 & owner. |
| Desktop | Edge | Current (`158.0.4370.45`) | **Verified (WebDriver subset)** | Hosted run `52419641608` (`ubuntu-24.04`). Picture comparisons and full Release Gate suites remain uncovered on native Edge (`OD-06`). |
| Desktop | Edge | Oldest in 30-month window (`126`–`127`) | **Uncovered** | Not provisioned on GitHub-hosted runners; also in `OD-10` range (`125`–`130`). Routed to Stage 3 & owner (`OD-06`, `OD-10`). |
| Desktop | Chrome | Current | **Uncovered on GitHub Actions** | Covered locally via Playwright Chromium (`pnpm test`), not measured as native Chrome on `browser-verification.yml`. Routed to Stage 3 (`OD-06`). |
| Desktop | Chrome | Oldest in 30-month window (`126`–`127`) | **Partially covered locally (Chromium 125)** | Local `conformance:oldest` covers Chromium 125; native Chrome floor on GitHub Actions remains uncovered. Routed to Stage 3 & owner (`OD-06`, `OD-10`). |
| Mobile | Chrome | Current & oldest in window | **Uncovered** | No mobile device/emulator target in `browser-verification.yml`. Routed to Stage 3 & owner (`OD-06`). |
| Mobile | Edge | Current & oldest in window | **Uncovered** | No mobile device/emulator target in `browser-verification.yml`. Routed to Stage 3 & owner (`OD-06`). |
| Mobile | Firefox | Current & oldest in window | **Uncovered** | No mobile device/emulator target in `browser-verification.yml`. Routed to Stage 3 & owner (`OD-06`). |
| Mobile | Safari (iOS / iPadOS) | Current & oldest in window | **Uncovered** | No iOS/iPadOS simulator or device target in `browser-verification.yml` (also affects `OD-10` for Safari 17.6–18.x). Routed to Stage 3 & owner (`OD-06`, `OD-10`). |
| All hosted targets | Picture comparisons & full Release Gate suites | All First Tier families | **Uncovered on GitHub Actions** | `browser-verification.yml` currently runs the 12-check WebDriver subset (Button, Loading Indicator, Menu fallback). Extending hosted coverage to picture comparisons and full First Tier Release Gate suites is routed to Stage 3 (`OD-06`). |
