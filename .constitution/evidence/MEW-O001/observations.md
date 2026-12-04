# Button and Icon Button Expressive review

The Material Button and Icon Button Overview, Specs, Guidelines, and Accessibility pages rendered on 2026-12-04. The AndroidX `919e948eaa351c590e7e6fc89d4014fad7a6e78c` pin supplied face dimensions, colors, widths, and shape values. The checked-in web reference supplied the 48 CSS px target. Measuring the focus illustrations at the 40 CSS px face scale gave a 3 CSS px ring and a 2 CSS px gap. [Button Specs](https://m3.material.io/components/buttons/specs) · [Icon Button Specs](https://m3.material.io/components/icon-buttons/specs)

The focused Chromium run passed 33 cases in Playwright 1.64.1 against Chromium 156.0.8078.4. Each fixture rendered its public control in Svelte, React, or web components. The coverage includes square-start Button variants, pressed and selected corners, both media color schemes, emulated forced colors, keyboard focus, edge clicks, repeated activation, selected Icon Button glyphs, and the Foundation tooltip composition. Tooltip tests checked the accessible description, pointer entry into the tooltip, keyboard discovery, and Escape with focus retained. [Expressive checks](../../../conformance/tests/expressive-buttons.test.ts)

The picture capture passed eight cases in Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2, and Chromium 125.0.6422.141. The larger native targets reserve additional space for the same small and extra-small faces. Icon Buttons that use the default variant now render filled. Each current matcher reads a new Expressive baseline. The historical baseline files retain their original contents.

## Cross-browser comparison

The 184-case run used Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2, and Chromium 125.0.6422.141. It passed 177 cases, including all 24 picture comparisons and the cross-framework Parity cases. The seven failures were three Firefox focus contrast checks at 2.94:1, three WebKit text contrast checks at 2.90:1, and one Firefox React radius read of 19.983 CSS px after all four activations. The stylesheet now uses ButtonFace with ButtonText for ordinary faces, CanvasText for the focus ring, and the inverse canvas pair for selection. The repeated press assertion waits for the final 20 CSS px radius. The follow-up run passed all 36 affected cases across the four engines. Conformance type checking reported zero errors and zero warnings.

## Motion

The two official detail sheets sample at 24 frames per second (fps), with the full official clips sampled at 16 fps. The local Svelte recordings sample at 24 fps in Chromium 156.0.8078.4. The Button trace records four mouse activations with 40–44 ms between a release and the next down event. The normal clip shows intermediate corners, and the reduced clip shows discrete pressed and rest corners. The Icon Button clips show the outline-to-filled bookmark and the inverse selection shape. The normal focus ring follows the rounded-to-pressed transition on Space. The device-reduced trace records only the held progress value during a press.

| Clip | Sample range |
| --- | --- |
| Button official detail | 2.4–3.6 s |
| Button normal detail | 1.6–2.55 s |
| Button reduced detail | 1.35–2.3 s |
| Icon Button official detail | 3.3–4.35 s |
| Icon Button normal detail | 1.25–2.3 s |
| Icon Button reduced detail | 1.85–2.95 s |

## Limits

The Button review leaves exact agreement with the optional modified rapid-input curve open under BUTTON-03. Material gives a demonstration without numeric parameters on the rendered Accessibility page. The enlarged label case doubles 14 CSS px to 28 CSS px through the typography token. Browser text zoom remains unmeasured. The cold Vite startup investigation remains with EPIC-P. Native browser-floor coverage remains with EPIC-Q.

An early Chromium run lost built fixture modules during a concurrent build. A later process ended while waiting for the browser lock, and an acquisition bound interrupted the first retry before execution. The completed cross-browser run used serialized builds and fixtures. [Button press frames](button-repeat-motion.png) · [Icon Button reduced motion frames](icon-button-reduced-motion.png) · [Icon Button focus](icon-button-focus.png) · [Motion measurements](motion-measurements.jsonl) · [Picture measurements](picture-measurements.jsonl)
