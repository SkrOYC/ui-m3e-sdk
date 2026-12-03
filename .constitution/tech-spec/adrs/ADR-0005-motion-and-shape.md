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
