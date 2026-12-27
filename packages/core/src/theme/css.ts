import { uiM3eAttributePrefix } from "../diagnostics/prefix.js";
import { themeColorRoles } from "./baseline.generated.js";
import { themeInheritedAttribute } from "./boundary.js";
import { cssCustomPropertyName, markerAttributeName } from "./brands.js";
import type { CssCustomPropertyName, MarkerAttributeName } from "./brands.js";
import type { Theme, ThemeContrastLevel } from "./types.js";
import { requireHexColor, requireSafeCssCustomValue } from "./validation.js";

export interface ThemeRegionTarget {
  readonly style: {
    readonly removeProperty: (name: CssCustomPropertyName) => void;
    readonly setProperty: (name: CssCustomPropertyName, value: string) => void;
  };
  readonly setAttribute: (name: MarkerAttributeName, value: string) => void;
  readonly removeAttribute?: (name: MarkerAttributeName) => void;
}

export interface ApplyThemeOptions {
  readonly contrastLevel?: ThemeContrastLevel;
}

interface CssDeclaration {
  readonly name: CssCustomPropertyName;
  readonly value: string;
}

const appliedThemeProperties = new WeakMap<
  object,
  ReadonlySet<CssCustomPropertyName>
>();
const systemColorPrefix = "--md-sys-color-";
const colorRoleSet: ReadonlySet<string> = new Set(themeColorRoles);
const themeAttribute = markerAttributeName(`${uiM3eAttributePrefix}-theme`);
const contrastAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-contrast`
);

const escapeCssString = (value: string): string => {
  const escaped: string[] = [];

  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;

    if (character === "\\" || character === '"') {
      escaped.push(`\\${character}`);
    } else if (codePoint < 0x20 || codePoint === 0x7f) {
      escaped.push(`\\${codePoint.toString(16)} `);
    } else {
      escaped.push(character);
    }
  }

  return `"${escaped.join("")}"`;
};

const colorCustomProperties = (
  theme: Theme,
  contrastLevel: ThemeContrastLevel
): readonly CssDeclaration[] =>
  themeColorRoles.map((role) => {
    const light = requireHexColor(
      theme.colors[contrastLevel].light[role],
      `theme color ${role} light`
    );
    const dark = requireHexColor(
      theme.colors[contrastLevel].dark[role],
      `theme color ${role} dark`
    );

    return {
      name: cssCustomPropertyName(`--md-sys-color-${role}`),
      value: `light-dark(${light}, ${dark})`,
    };
  });

const nonColorCustomProperties = (theme: Theme): readonly CssDeclaration[] => {
  const declarations: CssDeclaration[] = [];

  for (const [name, value] of Object.entries(theme.system).toSorted(
    ([first], [second]) => first.localeCompare(second)
  )) {
    if (value === undefined) {
      continue;
    }

    const property = cssCustomPropertyName(name);
    const colorRole = property.startsWith(systemColorPrefix)
      ? property.slice(systemColorPrefix.length)
      : undefined;

    if (colorRole !== undefined && colorRoleSet.has(colorRole)) {
      continue;
    }

    declarations.push({
      name: property,
      value: requireSafeCssCustomValue(value, property),
    });
  }

  for (const [name, value] of Object.entries(theme.components).toSorted(
    ([first], [second]) => first.localeCompare(second)
  )) {
    if (value === undefined) {
      continue;
    }

    const property = cssCustomPropertyName(name);

    declarations.push({
      name: property,
      value: requireSafeCssCustomValue(value, property),
    });
  }

  return declarations;
};

const renderDeclarations = (declarations: readonly CssDeclaration[]): string =>
  declarations
    .map((declaration) => `  ${declaration.name}: ${declaration.value};`)
    .join("\n");

const renderRule = (
  selector: string,
  declarations: readonly CssDeclaration[]
): string => `${selector} {\n${renderDeclarations(declarations)}\n}`;

export const prepareThemeCss = (theme: Theme): string => {
  const themeSelector = `[${themeAttribute}=${escapeCssString(theme.name)}]`;
  const standardDeclarations = [
    ...colorCustomProperties(theme, "standard"),
    ...nonColorCustomProperties(theme),
  ];
  const rules = [renderRule(themeSelector, standardDeclarations)];

  for (const contrastLevel of ["medium", "high"] as const) {
    rules.push(
      renderRule(
        `${themeSelector}[${contrastAttribute}=${escapeCssString(contrastLevel)}]`,
        colorCustomProperties(theme, contrastLevel)
      )
    );
  }

  // No color-scheme declaration: one here would compete with scheme region
  // selection at equal specificity, and light-dark() then resolves through
  // the inherited scheme, defaulting to the device preference.
  const automaticContrastSelector = [
    themeSelector,
    ...(["standard", "medium", "high"] as const).map(
      (level) => `:not([${contrastAttribute}=${escapeCssString(level)}])`
    ),
  ].join("");
  const automaticHighContrastRule = renderRule(
    automaticContrastSelector,
    colorCustomProperties(theme, "high")
  )
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  rules.push(
    `@media (prefers-contrast: more) {\n${automaticHighContrastRule}\n}`
  );

  return `${rules.join("\n\n")}\n`;
};

export const applyTheme = (
  region: ThemeRegionTarget,
  theme: Theme,
  options: ApplyThemeOptions = {}
): void => {
  const contrastLevel = options.contrastLevel ?? "standard";
  // color-scheme is never written inline: an inline declaration beats every
  // stylesheet scheme region rule, so scheme resolution is left to the cascade.
  const declarations = [
    ...colorCustomProperties(theme, contrastLevel),
    ...nonColorCustomProperties(theme),
  ];
  const nextNames = new Set<CssCustomPropertyName>(
    declarations.map((declaration) => declaration.name)
  );
  const previousNames =
    appliedThemeProperties.get(region) ?? new Set<CssCustomPropertyName>();

  for (const name of previousNames) {
    if (!nextNames.has(name)) {
      region.style.removeProperty(name);
    }
  }

  for (const declaration of declarations) {
    region.style.setProperty(declaration.name, declaration.value);
  }

  region.setAttribute(themeAttribute, theme.name);

  if (region.removeAttribute === undefined) {
    region.setAttribute(themeInheritedAttribute, "false");
  } else {
    region.removeAttribute(themeInheritedAttribute);
  }

  appliedThemeProperties.set(region, nextNames);
};
