# Android Menu input

On 2026-12-29 the [fixture revision](https://github.com/SkrOYC/ui-m3e-sdk/tree/9bfae0939887e75f2081f5c4c2e67da06b78b0a3/conformance) ran in installed browsers on disposable Android 16 emulators. Each browser reached Grid by touch with scripts blocked and changed Show preview from checked to unchecked after activation. This gives 18 scrolling cases and 18 checkbox activations. The picture comparisons below count separate observations. The devices were emulated.

## Environment and inputs

The Android Emulator 37.1.11.0 used the Google APIs x86_64 image for API 36, revision 7, build BE2A.250530.026.F3. Android Debug Bridge 37.0.1 supplied touchscreen swipes and taps. Each session used Vite 8.4.3 and a fresh browser installation or the browser included with the image. The 310 compiled files in the workspace packages matched the later First Tier build byte for byte.

| Installed browser | Screen and density | CSS width and device pixel ratio | Source |
| --- | --- | --- | --- |
| Chrome 133.0.6943.137 | 1080 × 2400 at 420 dpi | 412 px, 2.625 | Image build 694313738. Additional sample outside the two target versions. |
| Firefox 128.0 | 1080 × 2400 at 320 dpi | 540 px, 2 | [July 9, 2024 release](https://www.mozilla.org/en-US/firefox/android/128.0/releasenotes/) and [Android build](https://archive.mozilla.org/pub/fenix/releases/128.0/android/fenix-128.0-android-x86_64/) |
| Firefox 162.0.2 | 864 × 1728 at 320 dpi | 432 px, 2 | [December 21, 2026 release](https://www.mozilla.org/en-US/firefox/android/162.0.2/releasenotes/) and [Android build](https://archive.mozilla.org/pub/fenix/releases/162.0.2/android/fenix-162.0.2-android-x86_64/) |

The Firefox APKs passed signature verification with the same v2 signer. SHA-256 was `e423a3d27c4f8a21c34203072d81244fb001d006f38ba5546754080fc9806f48` for 128.0 and `a7f496ad3bef9f7be8affc843010ce5ff9c1ba64161637116ab0b40b3bbda3d7` for 162.0.2. [Mozilla’s mobile version feed](https://product-details.mozilla.org/1.0/mobile_versions.json) reported 162.0.2 at verification.

## What the probes checked

1. Build the fixtures with `pnpm --filter @ui-m3e-sdk/conformance... build` in the frozen workspace. Serve them over a loopback port forwarded with `adb reverse`. Use a same-origin parent to observe the child. The [shared script-blocking proxy](../../../conformance/cloud/script-block-proxy.ts) removes scripts from the compact response.
2. Load `/cases/menu/{framework}?case=edge&open=true&dir={ltr|rtl}` in a 280 × 280 CSS px frame at the viewport origin. Require an initially unscrolled Menu with six actions and zero child scripts. Derive the popup and trigger bounds from the [shared Menu checks](../../../conformance/cloud/checks.ts). Confirm the actual viewport, density and top of the page against the device screen.
3. Send an upward `adb shell input touchscreen swipe` near the vertical centerline of the popup. Use 600 ms on Chrome and 500 ms on Firefox. Check that scrollTop increases, that the whole last action comes into view and that the action receives a hit at its center. If it is still outside, continue with another real swipe. Capture the screen before the shared per-action checks scroll individual rows. Check all six targets, including the parent and child hit tests, while the trigger and popup stay fixed.
4. Open the activated `/cases/menu/{framework}?open=true&dir={ltr|rtl}` with all six actions visible. Use the browser viewport on Chrome and a 360 × 600 CSS px child on Firefox. Tap the measured center of Show preview using `adb shell input touchscreen tap`. Require a trusted touch pointer and a change from checked to unchecked. The List selection remains visible.

## Results

Chrome and Firefox 162 used the anchor path. Each reached Grid with one swipe. The Chrome popup moved 112.76 of 113 CSS px at its fractional pixel ratio. Firefox 162 moved 113 of 113 px. Firefox 128 lacked the combined anchor positioning and anchor-scope condition. One swipe left Grid outside the 152 px popup. A second moved the offset to 168 or 169 of 169 px and exposed the complete row. All three browsers showed a thumb in the first swipe sample. The idle samples taken at least 1.7 seconds later lost the visible thumb. [Scrolling samples](android-scroll.png) · [Activated samples](android-tap.png)

The following comparisons count every differing decoded RGBA pixel against the Svelte capture in the same browser and direction. Each pair of numbers gives React first and Web Components second. The comparison uses the original fixture images at capture resolution. The linked pages above show selected scaled copies. Scroll results use the actual resting positions, with no correction for differing offsets.

| Browser | Direction | Before swipe | At rest | After tap |
| --- | --- | ---: | ---: | ---: |
| Chrome 133 | LTR | 0 / 0 | 0 / 0 | 0 / 0 |
| Chrome 133 | RTL | 0 / 0 | 0 / 0 | 0 / 0 |
| Firefox 128 | LTR | 0 / 0 | 4,048 / 4,048 | 27 / 27 |
| Firefox 128 | RTL | 0 / 0 | 6,103 / 4,057 | 27 / 27 |
| Firefox 162 | LTR | 0 / 0 | 0 / 0 | 0 / 11 |
| Firefox 162 | RTL | 0 / 0 | 0 / 0 | 138 / 0 |

Twelve of the 18 picture sets matched exactly. All initial captures matched. Firefox 128 stopped at slightly different subpixel positions after the second swipe. The final row bottoms ranged from 208 to 209 CSS px. The two Firefox versions also showed small differences after a tap, up to seven levels in a color channel. These are recorded differences. There is no tolerance or device-wide parity claim.

## Excluded attempts

A shorter Chrome trial did not expose Grid. Clipping the viewport through the browser screenshot API also changed the observed scroll position. The scrolling evidence uses the device framebuffer. The activated Chrome picture uses a CSS-pixel browser capture. Firefox uses the device framebuffer cropped to the child viewport. The original Firefox 128 configuration reported a 279 px child at fractional scaling. It did not count toward the 280 px check. The measured configuration used two physical pixels per CSS pixel. A stalled graphics backend in the newer Android trial yielded no observation. The reported Firefox 162 session used software rendering through ANGLE with Vulkan disabled.

No physical phone, Android Edge, or Android Chrome floor or current release was available. The emulator image supplied the measured Chrome version. The [Chrome for Testing downloads](https://github.com/GoogleChromeLabs/chrome-for-testing#supported-platforms) used by the desktop jobs provide desktop builds. No eligible Android Chrome or Edge build was present for the required versions. The Firefox measurements cover the two installed mainline versions only. Recompute the required releases for the actual candidate.
