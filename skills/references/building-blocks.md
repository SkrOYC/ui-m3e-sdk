# Design with Building Blocks

Start from the interaction and accessibility requirements. Identify the controls, keyboard behavior, names, focus transitions, and state that callers need. Use a public Foundation Library primitive when it supplies that behavior.

Record the component’s shared options and safe defaults, named parts, responsive forms, and Operating Agent actions. Keep the state and behavior reusable across framework renderers, and let each renderer use its own conventions for props, markup, and state updates.

Choose the primitives from `@ui-m3e-sdk/core/blocks` that serve the design:

- Use `interactionFeedback` to resolve elevation and state-layer feedback. Use `bindPress` to bind press feedback to a target and clean up the binding when it unmounts.
- Use `motionSprings` and `createSpring` for Material motion. Respect the region’s reduced-motion preference and make the final state apparent when motion is reduced.
- Use `materialShapes` or the geometry constructors for shapes. Use `createMorph` when the design transitions between shapes.

Attach a stable `data-ui-m3e` marker to each owned part. Scope your styles to those markers and compose them from the region’s design properties. Keep native semantics and provide a visible focus indicator. Check keyboard and right-to-left use, accessibility and contrast, initial server markup, and any Operating Agent actions you expose.
