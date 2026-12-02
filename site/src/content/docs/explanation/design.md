---
title: How behavior and appearance work together
description: The shared contracts behind the three framework adapters.
---

## One behavior and appearance model

A component description records the shared options, parts, responsive forms, and available Operating Agent actions. The React, Svelte, and Web adapters use the same description and share the appearance stylesheet. Each adapter exposes a framework-native entry point while carrying the same contract into rendered markup.

The Foundation Library supplies keyboard, focus, selection, and other accessible behaviors for overlapping components. The library implements the behaviors that are specific to Material. The shared Building Blocks supply interaction feedback, motion springs, and shapes, so those behaviors can use the same design language.

## Theme boundaries

Core styles read custom properties from the nearest theme region. A region can change its palette, color scheme, typography, or motion preference independently of surrounding page content. The component styles target their own marked parts, which lets the library share a page with components from another system.

[Apply a brand theme](../../how-to/theming/) when you need to create or scope a theme.

## Preview and fidelity

A Component Family stays in preview until it passes the Release Gate and the owner approves its appearance and motion. The [Status Table](../../reference/status/) identifies each family’s phase. The [Deviation list](../../reference/deviations/) records deliberate departures from the pinned Material Reference and their reasons.
