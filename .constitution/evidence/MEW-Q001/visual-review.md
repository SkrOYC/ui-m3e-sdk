# First Tier browser states and motion

The 2026-12-29 review compared the rendered Material examples with the public SDK fixtures. The [hosted checks](observations.md#integrated-desktop-verification) identify the desktop sessions. The pictures below show local SDK renders only. The motion sheets use presented video frames from the repository's motion helper or measured animation offsets. Recording times belong to each clip. They do not measure input latency.

## Menu

The [Material specifications](https://m3.material.io/components/menus/specs) show a raised panel, aligned icons, separate selected surfaces and a press spreading from the touch point. The [guidelines](https://m3.material.io/components/menus/guidelines) place the submenu beside its parent. The Web Components fixture in Chromium 156.0.8078.4 showed both palettes in light and dark schemes. Each single-line item painted a 44 CSS px state surface within a 48 CSS px target. Hovering Export left its icon, text and arrow visible beside the child.

![Standard, vibrant and nested Menus in light and dark schemes](menu-states.png)

In the [narrow keyboard cases](menu-adjacent.png), the child previously covered Export at 280 and 324 CSS pixels wide. The repeat measured 48 placements across both directions in Chromium 125 and 156, Firefox 157 and WebKit 27.2. At the tested widths the child edge met the parent row within one CSS pixel. Moving to Plain text and back restored focus to Export without moving the parent row.

With page scripts blocked, [the 280 × 280 Menu](menu-compact.png) scrolled 169 CSS pixels in Chromium 125.0.6422.141. At a height of 540 CSS pixels the longer, grouped Menu previously cut off 21 pixels of Grid. Its center could still receive a hit. At widths of 280, 324 and 390, a wheel gesture now moves the popup content 33 pixels and shows the complete row from y = 480 to 528. All 18 adapter and direction combinations passed.

The [opening example](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmhln3y77-GM3_Menus_Guidelines%2018_IA_v02.mp4?alt=media) was sampled at 20 fps. Svelte recordings at 25 fps show [the panel appearing](menu-open.png) and [the reduced-motion control](menu-reduced.png). On Escape the full-motion panel faded away. In reduced motion the panel went from open to closed between successive presented frames. Fifteen repeats of the initial render and activation comparison in each adapter and browser project passed all 180 exact comparisons.

The [Material touch example](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmhlnmpgd-GM3_Menus_Guidelines%2024_IA_v02.mp4?alt=media) was sampled at 24 fps. In Chromium, the Svelte checkbox cleared on a tap near the upper right and selected again on a tap near the lower left. The circle started near each contact and faded inside the row. With reduced motion, the check changed without a moving circle. Canceling a touch cleared the feedback without changing selection in all three adapters. These are desktop browser inputs with touch enabled.

![Two press origins and reduced motion on the Show preview checkbox](menu-touch.png)

The [scrolling example](https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmhloe6n0-GM3_Menus_Guidelines%2027_IA_v01.mp4?alt=media) shows a persistent thumb. The [long Menu comparison](menu-scroll.png) used a 360 × 400 viewport and Chromium 156 with scrollbar hiding disabled in the test harness. Each adapter scrolled 179 CSS pixels with wheel input and focused the last action with End. Classic mode kept a 15 CSS px gutter and a visible thumb. Overlay mode had no gutter and showed the thumb during scrolling. It disappeared after 2.3 seconds at rest. A control with `overflow-y: scroll` and `scrollbar-gutter: stable` had the same result. MENU-08 remains open.

### First wheel input

In [CI run 52546747186](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52546747186), Chromium left only 19 of Grid's 48 CSS pixels visible at 280 × 540 in Svelte and 324 × 540 in Web Components. A frame trace showed that scrolling could reach 37 CSS pixels and then reset to zero during the initial corner transition.

The [late Theme case](../../../conformance/cases/menu/expressive.test.ts) changes the corner size from 16 to 8 CSS pixels and sends a single wheel gesture immediately after hover. Removing only the new pre-activation rule reproduced the failure in all three Chromium adapters. At `f5ce692` the same gesture exposed the full row. The 12 new browser cases and 210 Chromium repeats passed. Frame samples showed the initial panel staying visible, the reopened panel fading in and the submenu opening beside its parent. Reduced motion kept the immediate transition.

![Before and after the initial scroll correction in Svelte, React and Web Components](menu-wheel.png)

### Longer labels and forced colors

At `ac15054`, “Portable document format” extended about 102 CSS pixels beyond the edge of a 280-pixel viewport. The [revised submenu](menu-long-labels.png) wraps the label within the available width. At `d447da6`, 64 Web Components comparisons covered short and long labels at widths of 280, 324, 390 and 640 CSS pixels in both directions and all four browser projects. The parent and child remained reachable. In the Chromium 125 frame samples, the parent stayed fixed and each visible frame contained the complete child panel. The [conformance cases](../../../conformance/cases/menu/expressive.test.ts) also check all three adapters and keyboard return.

Chromium 125 painted the vibrant checkmark white on white in a light forced-color scheme. In the dark scheme the strongest contrast was 1.59:1. The [corrected checkmark](menu-forced.png) and submenu arrow reached 21:1 in both simulated schemes. The comparison used decoded pixels at twice the CSS resolution. Actual platform palettes still require verification.

## Button

The [Button states](https://m3.material.io/components/buttons/specs) and [press example](https://m3.material.io/components/buttons/guidelines) show the ring following the face and a corner change on press. The [three-adapter comparison](button-states.png) shows rest, keyboard focus, hover, press, selection, disabled, dark and forced-color states. A selected label and a text icon had disappeared under a solid backplate. The corrected surface keeps both visible and removes the extra rectangle around the touch target. A separate keyboard ring follows the face.

The [React recording](button-press.png) was sampled at 20 fps from 1.10 to 1.85 seconds. Keep draft tightened its corners on press and retained the selected surface after release. The reduced-motion repeat changed state without the extended corner transition.

## Loading Indicator

The [Material example](https://m3.material.io/components/loading-indicator/overview) and a full 4.55-second Web Components cycle were sampled at 8 fps. The indeterminate examples turned through rounded, lobed and polygonal forms while the container edges stayed fixed. A reduced-motion RTL recording stayed still. In Firefox 157.0 with CSS `@scope` disabled, changing the nearest region to reduced motion settled the shape. The [425 and 905 ms samples](loading-regions.png) matched in every adapter. Restoring full motion resumed the morph.

## Progress Indicator

The [Material examples](https://m3.material.io/components/progress-indicators/guidelines) were sampled at 7 fps. In the [matched Svelte samples](progress-phases.png), the active segments advanced across the tracks with visible gaps. With reduced motion they stayed in place at 0, 875 and 1,750 ms. In the [Downloading example](progress-button.png), the arc moved in full motion while the icon and label stayed fixed. The reduced-motion arc held its position.

These observations leave native mobile behavior, the remaining supported-browser and picture checks, human keyboard and screen-reader sessions, and owner approval of appearance and motion outstanding.
