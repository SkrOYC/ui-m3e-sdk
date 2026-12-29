# MEW-Q001 Hosted Browser Verification Observations

- **Run URL:** `https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608`
- **Commit:** `ee483cc2a962b4876210993ec1d9518ff192f366`
- **Date:** `2026-12-28` (`2026-12-29T00:46:40Z`–`00:48:01Z`)
- **Full report:** `reference/reviews/browser-verification.md`

## Job Outcomes

### Safari (`162152008941`, `browser-verification-safari`)

- Runner: `macos26 / 20261215.0569.1`, macOS `26.7.3` (`25G342`)
- Browser / Driver: `Safari 27.2` / `safaridriver` `Included with Safari 27.2 (21625.2.8.18.4)`
- Fixture server: `VITE v8.4.3` at `http://127.0.0.1:4173/`
- Result: 12/12 PASS (`CSS @scope supported`, `280x280, CSS anchor-scope supported` across `svelte`, `react`, `web` in `ltr` and `rtl`)

### Firefox 128.0 Floor (`162152009297`, `browser-verification-firefox`)

- Runner: `ubuntu24 / 20261129.29.1`, `Ubuntu 24.04.5 LTS`
- Browser / Driver: `Mozilla Firefox 128.0` (`firefox-128.0.tar.bz2: OK`, SHA-256 `dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d`) / `geckodriver 0.37.1 (300705c65d1b 2026-07-17 09:25 +0000)` (`geckodriver-v0.37.1-linux64.tar.gz: OK`, SHA-256 `e815130ea95983e162ae91843b48d3a3ce991735635fce83a647afde21e09f7e`)
- Fixture server: `VITE v8.4.3` at `http://127.0.0.1:4173/`
- Result: 12/12 PASS (`CSS @scope unavailable`, `280x280, CSS anchor-scope unavailable` across `svelte`, `react`, `web` in `ltr` and `rtl`)

### Microsoft Edge (`162152009515`, `browser-verification-edge`)

- Runner: `ubuntu24 / 20261129.29.1`, `Ubuntu 24.04.5 LTS`
- Browser / Driver: `Microsoft Edge 158.0.4370.45` / `Microsoft Edge WebDriver 158.0.4370.45 (b68f961247905cbca598f78f879145c09aacc1cf)`
- Fixture server: `VITE v8.4.3` at `http://127.0.0.1:4173/`
- Result: 12/12 PASS (`CSS @scope supported`, `280x280, CSS anchor-scope supported` across `svelte`, `react`, `web` in `ltr` and `rtl`)

## Remaining Open Gaps (Hold `EPIC-R`)

- Safari `17.6`–`18.x` (no GitHub-hosted macOS image; routed under `OD-06` and `OD-10`)
- Native desktop Chrome and Edge floor (`126`–`130`; routed under `OD-06` and `OD-10`)
- Native desktop Chrome current and Firefox current (`162.0.2`) on `browser-verification.yml` (`OD-06`)
- All mobile browsers (Chrome, Edge, Firefox, Safari on Android/iOS/iPadOS; `OD-06`)
- Hosted picture comparisons and full First Tier Release Gate suites beyond Button, Loading Indicator, and initially open edge Menu (`OD-06`)
- Firefox ESR applicability (`115.47.0esr` / `153.9.0esr`; Stage 1 & owner)
