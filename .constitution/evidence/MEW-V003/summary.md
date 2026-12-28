# MEW-V003 evidence

reference/reviews/od-11-chromium-repro/ contains a standalone page, a headless probe, recorded results, a README, and an unfiled upstream bug-report draft. The page isolates the Chromium renderer crash when a fixed anchored popup with an active position-try fallback becomes a popover and receives inline position-try-fallbacks: flip-y.

The renderer crashed 20 of 20 runs without the reset in Chrome for Testing 156.0.8078.4, Google Chrome 157.0.8103.78, and Google Chrome 158.0.8127.88, and passed 20 of 20 with position-try: none !important on the popover. The independent milestone review repeated a lean probe of 3 iterations and saw 3 of 3 crashes without the reset and 3 of 3 passes with it on 156, 157, and 158.

reference/reviews/menu.md links the reproduction and the bug-report draft and records the reduced-motion trade-off. packages/core/css/components/menu.css is unchanged, and OD-11 stays open for the owner's ruling before EPIC-R. No bug was filed.
