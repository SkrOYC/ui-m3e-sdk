# MEW-V001 evidence

The Menu activation preservation check in conformance/cases/menu/menu.test.ts compared a script-blocked screenshot with the activated screenshot by exact buffer equality. The script-blocked capture could land while the Menu content border-radius transition from 0px to 16px was still running, so the rounded corners differed even though the settled presentation matched.

The fix adds settlePresentation, which polls from Node until the Menu content subtree has no pending or running animations, fonts are loaded, and the computed border radius is 16px. It runs before both captures. The comparison stays exact. No tolerance, mask, skip, or retry was added, and product source and menu.css are unchanged.

Local targeted repeats of "activation preserves initially open Menu markup" across Chromium, Firefox, and WebKit for Svelte, React, and web passed 180 of 180 at repeat-each 20 and 135 of 135 at repeat-each 15. The fresh milestone review repeated the same cases at repeat-each 5 and passed 45 of 45. Full pnpm conformance is read from hosted CI on the pull request head, because this box has no devenv font fixtures.
