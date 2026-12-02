# Button pilot picture verification

The Svelte captures were produced locally in devenv for the primary controls and the full size and variant matrix. The comparison read each committed PNG and compared its decoded RGBA pixels independently with Svelte, React, and Web in the same browser.

| Project | Browser | Fixture cases | Adapter comparisons | Changed pixels |
| --- | --- | ---: | ---: | ---: |
| chromium | 156.0.8078.4 | 2 | 6 | 0 |
| firefox | 157.0 | 2 | 6 | 0 |
| webkit | 27.2 | 2 | 6 | 0 |
| oldest-chromium | 125.0.6422.141 | 2 | 6 | 0 |

Local and hosted runs both passed 153 current-browser tests and 51 oldest-Chromium tests. The same eight reference files were read in both environments. A missing baseline and a one-pixel RGBA change each failed the comparator without changing reference bytes.

The fixture uses Roboto Regular and Medium 3.016 from the locked nixpkgs input. Both Chromium projects use the same LCD text setting for capture and verification. An isolated Fontconfig probe reproduced the earlier hosted difference and verified that the explicit setting removes it. Fresh local Chromium Svelte captures matched the existing Roboto references exactly.

[Initial all-browser mismatch](https://github.com/SkrOYC/ui-sdk-m3e/actions/runs/46802894500) · [Chromium-only mismatch with Roboto](https://github.com/SkrOYC/ui-sdk-m3e/actions/runs/46805046161) · [Passing hosted verification](https://github.com/SkrOYC/ui-sdk-m3e/actions/runs/46806475392)
