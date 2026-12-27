import { uiM3eAttributePrefix } from "../diagnostics/prefix.js";
import { markerAttributeName } from "./brands.js";
import type { MarkerAttributeName } from "./brands.js";

export const themeInheritedAttribute: MarkerAttributeName &
  `${typeof uiM3eAttributePrefix}-theme-inherited` = markerAttributeName(
  `${uiM3eAttributePrefix}-theme-inherited`
);
