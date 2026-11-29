---
id: ADR-0005
status: accepted
date: "2026-11-29"
certainty: settled
evidence: { kind: ruling, ref: reports/2026-11-29-interview-techspec.md, date: "2026-11-29", note: "C9, T16, T17; SPK-MEW-OD003" }
---
# ADR-0005 Motion and shape

## Context

Motion is in styles first, with script only as published exceptions (C9). `SPK-MEW-OD003` showed two things styles can't do: react to a keyboard press, and keep a spring's speed when interrupted.

## Decision

- Springs for both Motion Schemes are sampled at build time into `linear()` easings with a settle duration. Reduced motion removes movement and keeps fades.
- The Shape Scale is custom properties. Corner changes are transitions on corner radius.
- Press feedback: script marks the press for every input and drives the corner change with a real spring that keeps its speed (T16, T17). Before script loads, a pointer press falls back to a style transition.
- The library ports the shape math (`RoundedPolygon`, `Morph`, feature matching) to TypeScript and checks it against vectors produced by running the pinned Kotlin source.
- Fixed morphs, such as the loading indicator, are computed at build time into polygons with equal point counts and played as keyframes. `clip-path: shape()` is an enhancement only.
- The published script list: press state and press motion, the point a ripple starts from, morphing between two arbitrary shapes at run time, and motion that follows a gesture.

## Alternatives considered

- **Opus and Codex designs** both kept press feedback in styles and listed interruption as a possible exception; the owner ruled it scripted from the start.
- An existing shape package: the only one with a parity claim comes from a competing library and targets another upstream version.

## Consequences

Assumed until observed: every button carries the press script; sampled polygons look smooth; and the pre-script and scripted press paths look alike at rest.
