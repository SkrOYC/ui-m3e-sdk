---
name: ui-m3e-sdk
description: Choose, compose, or theme Material 3 Expressive components from @ui-m3e-sdk in React, Svelte, and Web Components. Use when setting up the library, adding or modifying its controls, or designing a custom component with its Building Blocks.
license: Apache-2.0
---

# Build with ui-m3e-sdk

Check the app’s installed adapter and core versions first. Open `node_modules/@ui-m3e-sdk/<package>/docs/llms.txt`, then read the page for each component you use. The descriptions in that release specify the shared options, parts, responsive forms, and Operating Agent actions. Check the adapter’s public types for framework-specific props, events, and composition.

For Yarn Plug'n'Play, read the installed core docs through Yarn's filesystem. Use `llms.txt` for the index or `components/button.md` for the Button page.

```sh
yarn node --input-type=module -e 'import { readFileSync } from "node:fs"; console.log(readFileSync(new URL("../docs/" + process.argv[1], import.meta.resolve("@ui-m3e-sdk/core")), "utf8"))' llms.txt
```

- To choose a component and compose its parts, read [Choose and compose components](references/composition.md).
- To set up a brand palette, typography, or region preferences, read [Theme a region](references/theming.md).
- When no existing family covers the requirement, read [Design with Building Blocks](references/building-blocks.md).

Prefer an existing family that matches the behavior. Use its public subpath, provide a meaningful accessible name, and check keyboard interactions and focus in the rendered app. For a control an Operating Agent must use, check discovery by name and the actual outcome of an action through the installed Foundation Library’s agent bridge. Preserve the component release status recorded by the library.
