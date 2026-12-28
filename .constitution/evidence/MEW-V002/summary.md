# MEW-V002 evidence

The WebKit React Dialog touch gate in conformance/cases/dialog/release-gates.test.ts raced the opening clip-path transition. share.click({ trial: true }) checks only the action center, while expectTouch samples 25 points across the 48 by 48 CSS px center, including edges. During opening, the center becomes actionable before the edge points, so a loaded host could fail at density 0 even though the settled dialog is correct.

The fix adds settleDialog, which polls from Node until the dialog-content subtree has no pending or running animations and no data-starting-style, after the trial click and before expectTouch. Touch assertions, sampling, and tolerances are unchanged.

Local release-gates.test.ts runs across Chromium, Firefox, and WebKit passed 150 of 150 at repeat-each 5 and 90 of 90 at repeat-each 3.

The Chromium Text Field density picture drift was already fixed by ancestor commit 457a717, which replaced the person.svg mask with person-mask-24.png. The Firefox web-fill timeouts named by the ticket were in conformance/tests/web-fill.test.ts, outside the owned paths, and did not appear in the hosted CI logs inspected for this lane. Full pnpm conformance is read from hosted CI on the pull request head.
