---
id: ADR-0005
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "T16 and T17; C9 in reports/2026-11-28-interview-architecture.md; measured by SPK-MEW-OD003" }
---
# ADR-0005 Motion and shape

## Context

Motion is in styles first, with script only as published exceptions (C9). `SPK-MEW-OD003` showed two things styles can't do: react to a keyboard press, and keep a spring's speed when interrupted.

## Decision

- The library implements the damped spring equation itself, in `blocks`. Build tools sample it into `linear()` easings for both Motion Schemes, and the same module drives scripted motion. Reduced motion removes movement and keeps fades.
- The Shape Scale is custom properties. Corner changes are transitions on corner radius.
- Press feedback: script marks the press for every input and drives the corner change with a spring that keeps its speed (T16, T17). Before script loads, a pointer press falls back to a style transition.
- The library ports the shape math to TypeScript and checks it against vectors produced from `MaterialShapes` at the pinned Compose commit and the published `androidx.graphics:graphics-shapes:1.0.1` source that Compose declares. The generator verifies the published source checksum. See [OD-07](../../reports/open-decisions.yaml) and [provenance](../../../reference/shapes/generated/provenance.json).
- Fixed morphs, such as the loading indicator, are computed at build time into polygons with equal point counts and played as keyframes. `clip-path: shape()` is an enhancement only.
- The published script list: press state and press motion, the point where a ripple starts, morphing between two arbitrary shapes at run time, and motion that follows a gesture.

## Alternatives considered

- **Opus and Codex designs** both kept press feedback in styles and listed interruption as a possible exception; the owner ruled it scripted.
- The Foundation Library's spring function: it's marked experimental, and its easing helper isn't exported.
- An existing shape package: the only one with a parity claim targets another upstream version (U16).

## Consequences

The Kotlin runner in devenv has produced committed shape and morph vectors with recorded provenance.

Assumed until observed:

- Every button carries the press script.
- Sampled polygons look smooth, and the two press paths look alike at rest.

### First Tier preview motion

- The [Menu stylesheet](../../../packages/core/css/components/menu.css) masks only the opening reveal. All 16 interruption and reopen checks retained 48 px targets. The shadow remains visible at rest, and an explicit reduced-motion region fades the full popup. Reversing after 25 ms can briefly expose the last strip during the fade. On coarse primary pointers, painting the keyboard-focused row separately preserved the outline, fill and shadow in Android Chrome. [Menu review](../../../reference/reviews/menu.md#reveal-and-focus) · [Interruption checks](../../evidence/MEW-W001/observations.md#menu)
- [Navigation rows](../../../packages/core/css/components/navigation.css) start at the expanded minimum and reflow as the standard rail expands, fitting a 160 px host. Chromium still clipped part of a long label at 50 ms. Its line ends were visible and interactive from the 100 ms sample through rest. Clipping the expanding rail to its bounds prevented [hits outside the rail](../../../conformance/cases/navigation/expressive.test.ts) in vertical writing. [Navigation review](../../../reference/reviews/adaptive-navigation.md#nav-04-through-nav-06)
- Dialog uses separate panel and scrim timing. The reduced-motion panel stays in place, and the compact editor can use trigger geometry supplied by the application. [Dialog review](../../../reference/reviews/dialog.md)
- The Menu and Dialog adapters preserve a server-open overlay's appearance through activation. They reflect the initial state until the Foundation Library commits a close. CSS defines subsequent transitions. [Menu stylesheet](../../../packages/core/css/components/menu.css) · [Dialog stylesheet](../../../packages/core/css/components/dialog.css)
- The Loading Indicator generator samples the resting contour from the pinned curves. The running morph retains equal-point correspondence. [Loading Indicator review](../../../reference/reviews/loading-indicator.md)
