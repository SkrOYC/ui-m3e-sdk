# MEW-V004 evidence

reference/reviews/od-12-threshold-review.md records an independent measurement of the 173-line set-aside threshold diff from PR #15. The extracted diff has sha256 f1426c0c1d4db9fd3e503ecd597bc019901c7a42805836d7c25c5eef0b0a6a2d.

Measurements cover viewport heights 280, 320, 360, 480, 640, and 900, popup heights from 64 to 496 CSS px plus the default 321 CSS px fixture, both inline directions, and browser and CSS zoom, on c454c6a plus the full diff and on HEAD plus the menu.css hunk, in Chromium 156, Firefox 157, and WebKit 27.2.

Across 93 non-CSS-zoom cases the variant matched the activated placement in every engine and both revisions, within 0.50 CSS px, while the interim try lists mismatched 54, 27, and 54 cases. At CSS zoom 1.5, y = 60, and four rows, the variant's blocked popup is 312 CSS px tall and its last row is unreachable, while the interim lists and the activated state stay reachable. The recommendation is to keep the interim c454c6a try lists and not adopt the diff as-is. The review carries MEW-K001, EPIC-F#follow-up:20e8d8b8727f, EPIC-J#follow-up:8608ecf782eb, and EPIC-K#follow-up:f70cdde52b38. reference/reviews/menu.md links the review. menu.css is unchanged, and OD-12 stays open for the owner's ruling before EPIC-R.

The fresh milestone reviewer recomputed the saved measurement JSON and independently re-ran a sample, including the CSS zoom 1.5 regression, and returned a clean verdict.
