---
title: Apply a brand theme
description: Scope a color palette and typography to a region.
---

After you [load the library styles](../setup/#load-styles-and-choose-a-region), choose the ancestor element that will contain the branded controls.

```html
<main id="workspace">
  <!-- Place your components inside this region. -->
</main>
```

## Generate a theme

Use a primary brand color to derive the color roles for light and dark schemes at standard, medium, and high contrast.

```ts
import { createTheme } from "@ui-m3e-sdk/core/theme";

const theme = createTheme({
  name: "workspace",
  sourceColors: { primary: "#006874" },
});
```

## Apply a prepared theme

For initial HTML, emit the result of `prepareThemeCss(theme)` from `@ui-m3e-sdk/core/theme` as a stylesheet after the base CSS. Use `prepareRegionAttributes` from `@ui-m3e-sdk/core/settings` to serialize the region's settings. For example, passing `{ override: { theme: theme.name } }` selects the prepared theme and follows the device for scheme and contrast.

To change the prepared theme or contrast in the browser, call `applyRegionSettings(region, { override: { theme: theme.name, contrast: "medium" } })`. The settings call writes region attributes. The stylesheet supplies the declarations. With `contrast: "auto"`, the stylesheet selects high contrast for a device preference of more contrast and standard otherwise.

For a descendant that changes only contrast, pass the parent region's settings in `inherited` when preparing attributes. In the browser, call `applyRegionSettings` on the descendant with only its contrast override. Both calls keep the inherited theme name, so the prepared stylesheet applies the theme's declarations on the descendant and selects its colors for that contrast. A descendant with only a hand-written `data-ui-m3e-contrast` attribute inherits the ancestor's declarations.

## Apply a theme in the browser

Use `applyTheme` when you need to write theme declarations directly to an element. If you also use `applyRegionSettings` on that element, call settings first, include the matching theme name in the override, and pass the desired contrast level to `applyTheme`.

```ts
import { applyRegionSettings } from "@ui-m3e-sdk/core/settings";
import { applyTheme } from "@ui-m3e-sdk/core/theme";

const region = document.querySelector<HTMLElement>("#workspace");
if (region) {
  const contrast = "medium";
  applyRegionSettings(region, {
    override: { theme: theme.name, scheme: "auto", contrast },
  });
  applyTheme(region, theme, { contrastLevel: contrast });
}
```

`applyTheme` writes inline declarations for the requested contrast level, with standard as the default. Those declarations take precedence over prepared theme declarations on the same element unless the prepared declarations use `!important`. Settings still control the scheme through the stylesheet. If you reapply settings on this element, include the theme name to keep its marker. Use prepared CSS when contrast needs to follow the device or change through region attributes. A descendant with an inherited theme name needs matching prepared CSS to change its contrast through settings. The matching stylesheet also applies its non-color declarations on that descendant. When prepared and runtime themes with the same name declare the same non-color property, a managed descendant uses the prepared value. An unmarked descendant inherits the runtime value. For a runtime-only theme, call `applyTheme` on that descendant with its own level to change its color declarations.

## Set the typeface

Material illustrates the type scale with Roboto and shows Roboto Flex for variable-font treatments. Its typography guidance also features Google Sans Flex as Google's variable brand typeface. The pinned Jetpack Compose typeface tokens specify the platform sans-serif family for both brand and plain roles. [Material typography](https://m3.material.io/styles/typography/overview/) · [Making Google Sans Flex](https://design.google/library/google-sans-flex-font)

The SDK uses the browser's `sans-serif` font by default. The SDK's screenshot fixtures load Roboto as `Fixture Roboto` for consistent measurements. To use a custom font in your app, load the font yourself and add these properties to the branded region after the base stylesheet.

```css
[data-ui-m3e-theme="workspace"] {
  --md-ref-typeface-brand: "Your Brand Font", sans-serif;
  --md-ref-typeface-plain: "Your Brand Font", sans-serif;
}
```

## Check contrast

Call `reportThemeContrast(theme)` from `@ui-m3e-sdk/core/theme` after changing colors. The report lists failing color-role pairs with their measured ratios, minimum ratios, schemes, and contrast levels. Your app can use the same report in development and production. Review the failures, then check the components in your app in both schemes.
