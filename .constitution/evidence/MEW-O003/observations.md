# Switch visual regression

The dated Material review covers the capsule track, keyboard focus, drag, icons, and both Motion Schemes. The SDK comparison used Svelte, React, and web component fixtures. [Switch family record](../../../reference/reviews/switch.md)

The 96-check Switch run passed with Chromium, Firefox, and WebKit. After the adapter attachment changes, 20 form and drag checks passed with those engines and Chromium 125. The form checks cover Enter and Space, submitted values, the separate submit control, and reset. A first attempt to start the motion recorder failed to connect to the fixture. The repeated recording produced all expected frames and measurements.

All 12 comparisons against the new Svelte pictures found zero differing decoded RGBA pixels. The change from the previous pictures fits inside the former 24 × 24 CSS px off-handle box. The off handle now uses 16 CSS px when the unselected icon is missing. The track and the rest of the pictures match their previous pixels. The four historical files used by MEW-E004 retain their recorded digests.

Fifteen Chromium recordings cover Expressive, Standard, device-reduced, and region-reduced motion and emulated touch in all three adapters. SDK contact sheets sampled at 24 fps show the handle grow during press, follow a horizontal drag, and settle after release. Expressive reaches about 37.9 CSS px before returning to 36. Standard reaches 36 CSS px to the nearest pixel. With reduced motion the geometry and base color update immediately, while the state layer fades. [Motion measurements](motion-measurements.json) · [React touch frames](touch-drag.png) · [Svelte keyboard focus](keyboard-focus.png)

EPIC-P retains cold fixture startup under SWITCH-06. EPIC-Q retains native mobile, Firefox, and Safari coverage. The touch measurements here use Chromium emulation.
