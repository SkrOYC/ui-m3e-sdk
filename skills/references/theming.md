# Theme a region

1. Import `@ui-m3e-sdk/core/css/index.css` or import `base.css` followed by the specific families’ CSS. On the Web, also import `@ui-m3e-sdk/web/css/buttons.css` for the wrappers.
2. Mark the containing region with `data-ui-m3e-scheme="auto"` and `data-ui-m3e-motion="auto"` to follow the user’s preferences. Use the public `@ui-m3e-sdk/core/settings` APIs when applying or saving settings.
3. For a brand palette, call `createTheme({ name, sourceColors: { primary } })` from `@ui-m3e-sdk/core/theme`. Use `applyTheme(region, theme)` in browser code. For initial HTML, emit `prepareThemeCss(theme)` after base CSS and put the theme name in the region’s `data-ui-m3e-theme` attribute.
4. Scope custom properties to that region. Use the theme’s documented system or component overrides. The default sans-serif uses device fonts. After you load a custom font, override `--md-ref-typeface-brand` and `--md-ref-typeface-plain` in the branded region’s stylesheet.
5. Run `reportThemeContrast(theme)` and inspect the rendered component in light and dark schemes. Verify visible focus, reduced motion, and behavior under the app’s intended density settings.
