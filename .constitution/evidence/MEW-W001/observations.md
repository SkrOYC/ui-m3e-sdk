# First Tier local review

The [Adaptive Navigation](../../../reference/reviews/adaptive-navigation.md#nav-01-through-nav-04), [Button](../../../reference/reviews/button.md#button-02-text-only-zoom) and [Menu](../../../reference/reviews/menu.md#menu-06-placement-on-2026-12-29) reviews describe the dated Material references, scenarios and observed limits. The pictures here are review samples. No committed local reference picture changed.

## Navigation

The corrected standard rail passed 356 Navigation checks, including 36 comparisons with the original pictures. Twenty-four controls that forced an expanded rail into a 160 px host had failed before the row minimum was released during expansion. The standard range remains 220–360 px. In Chromium, a long label was partly revealed at 50 ms and its opacity was about 0.59. The line ends stayed visible and interactive at 100, 150, 200, 267, 300 and 450 ms and at rest. This covered initial mount and toggle, both inline directions and five host widths from 160 to 320 px, for 140 samples. See the [20 fps review](../../../reference/reviews/adaptive-navigation.md#nav-04-through-nav-06) for the width change, selection handoff and reduced motion.

## Button

The disposable Firefox profile doubled label text while the viewport and the icon Part stayed fixed. The 100 px control box in the zoom pilot remained 100 px as its text grew from 16 to 32 px. In the fixture the label grew from 14 to 28 px. The test checks all 24 combinations of zoom, width, direction and adapter, including outlined and filled states, click and keyboard activation. Unmarked SVGs supplied at 12 and 32 px kept those dimensions in both slots. Sizing the fixture’s own glyph prevented the [overlap](button-zoom-before.png) without imposing the same sizing on an application’s icons. [After sizing](button-zoom.png) · [Motion](button-motion.png)

## Menu

The [placement samples](menu-placement.png), [constrained controls](menu-constraint.png), [measurements](menu-observations.json) and [scrollbar comparison](menu-scrollbars.png) preserve the distinction between tested layouts and unresolved placement cases. The [earlier recording](menu-motion.png) predates the additional reveal and shadow check.

A [Material Menu example](https://m3.material.io/components/menus/guidelines) sampled at 16 fps opens away from the invoker. Rechecking keyboard activation showed that the mask size was changing but the mask itself was absent during the measured opening frames in Chromium 156 and WebKit 27.2. The [Selectors specification](https://drafts.csswg.org/selectors-4/#useraction-pseudos) limits ancestor focus matching at the first top-layer element. Chromium 125 and Firefox 157 kept a mask even after the Menu stopped moving. That can cut the shadow off at the border on engines without [mask overflow support](https://bugs.webkit.org/show_bug.cgi?id=302080).

The [replacement recording](menu-reveal.png) uses the Svelte fixture in Chromium 156 at 320 × 510 CSS px. Arrow Down opens it and Escape dismisses it. Samples from `pnpm review:motion` at 20 fps show the lower popup appearing between 1.320 and 1.400 s. The upper popup starts to appear at 1.960 s and reaches its full extent by 2.160 s. An explicit reduced-motion region fades the full popup without a spatial reveal.

The mask was present in every sampled frame of the normal opening transition across the four local projects. It was absent at rest, on ordinary dismissal and in the reduced cases. All 16 interruption and reopen checks retained the full 48 px targets. A reversal 25 ms into opening releases the mask while the popup is still translucent. The final strip can appear momentarily as the popup fades. The [phone comparison](menu-phone.png) shows the separate focus and shadow repairs after Arrow Down on Android and after tapping Show preview in Mobile Safari. [Android measurements](../MEW-W002/android.md#menu-focus-and-elevation) · [Simulator measurements](../MEW-W002/safari.md)

## Verification revisions

The full local suites passed 3,085 cases in the current browsers and 1,009 in Chromium 125. The suites had 26 and 28 project-specific exclusions respectively. They ran at [98420ad](https://github.com/SkrOYC/ui-m3e-sdk/tree/98420ad789fc1553a64fd256bb80fe9b9f5e63e6). The [subsequent Menu run](https://github.com/SkrOYC/ui-m3e-sdk/tree/7fc6f766aea7db81c3ceb59353b78dc0efc218f9/conformance/cases/menu) passed 1,070 cases with 42 project-specific exclusions. The [coarse-pointer change](https://github.com/SkrOYC/ui-m3e-sdk/commit/72e3623dac2d2c0d632a932c9584b01c18dcf3b9) passed the 24 affected touch and keyboard checks. The scoped checks used the same four browser projects as the complete suites. The [hosted candidate](https://github.com/SkrOYC/ui-m3e-sdk/tree/093b5766dcd6d4c07b6a58f876e4c38eceaa24b5) includes both Menu repairs.
