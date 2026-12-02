---
title: Apply a brand theme
description: Scope a color palette and typography to a region.
---

After you [load the library styles](../setup/#load-styles-and-choose-a-region), choose the ancestor element that will contain the branded controls.

```html
<main id="workspace" data-ui-m3e-scheme="auto">
  <!-- Place your components inside this region. -->
</main>
```

## Generate and apply colors

Use a primary brand color to derive the color roles for light and dark schemes. Apply them to the region in browser code.

```ts
import { applyTheme, createTheme } from "@ui-m3e-sdk/core/theme";

const theme = createTheme({
  name: "workspace",
  sourceColors: { primary: "#006874" },
});

const region = document.querySelector<HTMLElement>("#workspace");
if (region) {
  applyTheme(region, theme);
}
```

To deliver the theme with the initial HTML, emit the result of `prepareThemeCss(theme)` as a stylesheet after the base CSS. Set `data-ui-m3e-theme="workspace"` on the region to match the theme name.

## Set the typeface

The library uses device fonts by default. The Material Reference uses the platform sans-serif typeface, which is typically Roboto on Android. Load Roboto or your own font in the app if you want to use it. After the base stylesheet, add these typeface properties to the branded region.

```css
[data-ui-m3e-theme="workspace"] {
  --md-ref-typeface-brand: Roboto, sans-serif;
  --md-ref-typeface-plain: Roboto, sans-serif;
}
```

## Check contrast

Call `reportThemeContrast(theme)` from `@ui-m3e-sdk/core/theme` after changing colors. Review the report for failed color-role pairs, then check the components in your app in both schemes.
