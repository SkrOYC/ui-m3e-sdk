export type TokenFamily = "comp" | "ref" | "sys";

export type TokenValueType =
  | "color"
  | "corner-size"
  | "dimension"
  | "duration"
  | "easing"
  | "font-family"
  | "font-weight"
  | "number"
  | "opacity"
  | "shape"
  | "spring"
  | "typography";

const upperBoundaryPattern = /(?<lower>[a-z0-9])(?<upper>[A-Z])/gu;
const acronymBoundaryPattern = /(?<first>[A-Z])(?<second>[A-Z][a-z])/gu;
const typographyNamePattern =
  /^(?<family>Body|Display|Headline|Label|Title)(?<size>Large|Medium|Small)(?<emphasized>Emphasized)?(?<part>LineHeight|Tracking|Font|Weight|Size)?$/u;
const motionSpringValuePattern =
  /^Spring(?<speed>Default|Fast|Slow)(?<use>Spatial|Effects)(?<measure>Damping|Stiffness)$/u;
const motionSpringKeyPattern =
  /^(?<speed>Default|Fast|Slow)(?<use>Spatial|Effects)$/u;

export const kebabName = (name: string): string =>
  name
    .replaceAll(acronymBoundaryPattern, "$1-$2")
    .replaceAll(upperBoundaryPattern, "$1-$2")
    .toLowerCase();

const typographyName = (property: string): string => {
  const match = typographyNamePattern.exec(property);

  if (match === null) {
    return kebabName(property);
  }

  const [, family, size, emphasized, part] = match;
  const styleName = kebabName(`${family}${size}`);
  const emphasis = emphasized === undefined ? "" : "emphasized.";
  const suffix = part === undefined ? "" : `.${kebabName(part)}`;

  return `${emphasis}${styleName}${suffix}`;
};

const motionSpringValueName = (property: string): string => {
  const match = motionSpringValuePattern.exec(property);

  if (match === null) {
    return kebabName(property).replace(/-cubic-bezier$/u, "");
  }

  const [, speed, use, measure] = match;
  return `spring.${kebabName(speed)}.${kebabName(use)}.${kebabName(measure)}`;
};

const motionSpringKeyName = (property: string): string => {
  const match = motionSpringKeyPattern.exec(property);

  if (match === null) {
    return kebabName(property);
  }

  const [, speed, use] = match;
  return `spring.${kebabName(speed)}.${kebabName(use)}`;
};

export const canonicalTokenName = (
  objectName: string,
  property: string
): string => {
  const propertyName = kebabName(property);

  if (objectName === "PaletteTokens") {
    return `md.ref.palette.${propertyName}`;
  }

  if (objectName === "TypefaceTokens") {
    return `md.ref.typeface.${propertyName}`;
  }

  if (
    objectName === "ColorDarkTokens" ||
    objectName === "ColorLightTokens" ||
    objectName === "ColorSchemeKeyTokens"
  ) {
    return `md.sys.color.${propertyName}`;
  }

  if (objectName === "ShapeKeyTokens" || objectName === "ShapeTokens") {
    return `md.sys.shape.${propertyName}`;
  }

  if (
    objectName === "TypeScaleTokens" ||
    objectName === "TypographyKeyTokens" ||
    objectName === "TypographyTokens"
  ) {
    return `md.sys.typescale.${typographyName(property)}`;
  }

  if (objectName === "MotionSchemeKeyTokens") {
    return `md.sys.motion.${motionSpringKeyName(property)}`;
  }

  if (
    objectName === "ExpressiveMotionTokens" ||
    objectName === "StandardMotionTokens"
  ) {
    return `md.sys.motion.${motionSpringValueName(property)}`;
  }

  if (objectName === "MotionTokens") {
    return `md.sys.motion.${propertyName.replace(/-cubic-bezier$/u, "")}`;
  }

  if (objectName === "ElevationTokens") {
    return `md.sys.elevation.${propertyName}`;
  }

  if (objectName === "StateTokens") {
    return `md.sys.state.${propertyName}`;
  }

  const componentName = objectName.endsWith("Tokens")
    ? objectName.slice(0, -"Tokens".length)
    : objectName;

  return `md.comp.${kebabName(componentName)}.${propertyName}`;
};

export const tokenFamily = (name: string): TokenFamily => {
  if (name.startsWith("md.ref.")) {
    return "ref";
  }

  if (name.startsWith("md.sys.")) {
    return "sys";
  }

  return "comp";
};

export const customPropertyName = (name: string): string => {
  const withoutComp = name.startsWith("md.comp.")
    ? name.slice("md.comp.".length)
    : name.slice("md.".length);

  return `--md-${withoutComp.replaceAll(".", "-")}`;
};

const pascalSegment = (segment: string): string =>
  segment.length === 0
    ? segment
    : `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`;

export const typedTokenName = (name: string): string =>
  name
    .split(/[.-]/u)
    .filter((segment) => segment.length > 0)
    .map(pascalSegment)
    .join("");

interface TokenTypeRule {
  readonly matches: (
    objectName: string,
    property: string,
    declaredType: string | null,
    name: string
  ) => boolean;
  readonly type: TokenValueType;
}

const tokenTypeRules: readonly TokenTypeRule[] = [
  {
    matches: (_objectName, _property, declaredType) =>
      declaredType === "ColorToken" || declaredType?.endsWith("Color") === true,
    type: "color",
  },
  {
    matches: (objectName, _property, declaredType) =>
      declaredType === "ShapeToken" || objectName === "ShapeKeyTokens",
    type: "shape",
  },
  {
    matches: (objectName, _property, declaredType) =>
      declaredType === "TypographyToken" ||
      objectName === "TypographyKeyTokens",
    type: "typography",
  },
  {
    matches: (objectName) => objectName === "MotionSchemeKeyTokens",
    type: "spring",
  },
  {
    matches: (_objectName, _property, declaredType) =>
      declaredType?.endsWith("Dp") === true ||
      declaredType?.endsWith("TextUnit") === true,
    type: "dimension",
  },
  {
    matches: (_objectName, _property, declaredType, name) =>
      declaredType?.endsWith("FontFamily") === true || name.endsWith(".font"),
    type: "font-family",
  },
  {
    matches: (_objectName, _property, declaredType, name) =>
      declaredType?.endsWith("FontWeight") === true || name.endsWith(".weight"),
    type: "font-weight",
  },
  {
    matches: (_objectName, _property, declaredType) =>
      declaredType?.endsWith("CubicBezierEasing") === true,
    type: "easing",
  },
  {
    matches: (_objectName, _property, declaredType) =>
      declaredType?.endsWith("TextStyle") === true,
    type: "typography",
  },
  {
    matches: (_objectName, property) => property.startsWith("Duration"),
    type: "duration",
  },
  {
    matches: (_objectName, property) => property.endsWith("Opacity"),
    type: "opacity",
  },
  {
    matches: (_objectName, property) => property.startsWith("CornerValue"),
    type: "corner-size",
  },
];

export const inferTokenValueType = (
  objectName: string,
  property: string,
  declaredType: string | null,
  name: string
): TokenValueType =>
  tokenTypeRules.find((rule) =>
    rule.matches(objectName, property, declaredType, name)
  )?.type ?? "number";

const resolvedKindTypes: Readonly<Record<string, TokenValueType>> = {
  color: "color",
  "corner-size": "corner-size",
  "cubic-bezier": "easing",
  dimension: "dimension",
  "rounded-shape": "shape",
  "shape-constant": "shape",
  "text-style": "typography",
};

export const tokenValueTypeForResolvedKind = (
  kind: string
): TokenValueType | null => resolvedKindTypes[kind] ?? null;
