import { cssCustomPropertyName } from "./brands.js";
import type { CssCustomPropertyName } from "./brands.js";
import type { ThemeHexColor } from "./types.js";

const hexColorPattern = /^#[\da-f]{6}$/iu;
const systemPropertyPattern = /^--md-sys(?:-[a-z\d]+)+$/u;
const componentPropertyPattern =
  /^--md(?!-sys(?:-|$))(?!-ref(?:-|$))(?:-[a-z\d]+){2,}$/u;
const unsafeCssValuePattern = /[;{}]/u;
const cssCommentTokenPattern = /\/\*|\*\//u;

const isThemeHexColor = (value: string): value is ThemeHexColor =>
  hexColorPattern.test(value);

const hasControlCharacter = (value: string): boolean => {
  for (let index = 0; index < value.length; index += 1) {
    const codePoint = value.codePointAt(index) ?? 0;

    if (codePoint < 0x20 || codePoint === 0x7f) {
      return true;
    }
  }

  return false;
};

const hasBalancedCssTokens = (value: string): boolean => {
  const closingTokens = new Map([
    [")", "("],
    ["]", "["],
  ]);
  const stack: string[] = [];
  let quote: string | undefined;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];

    if (character === "\\") {
      index += 1;

      if (index >= value.length) {
        return false;
      }

      continue;
    }

    if (quote !== undefined) {
      if (character === quote) {
        quote = undefined;
      }

      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
    } else if (character === "(" || character === "[") {
      stack.push(character);
    } else if (
      (character === ")" || character === "]") &&
      stack.pop() !== closingTokens.get(character)
    ) {
      return false;
    }
  }

  return quote === undefined && stack.length === 0;
};

export const requireHexColor = (
  value: string,
  label: string
): ThemeHexColor => {
  const normalized = `#${value.slice(1).toLowerCase()}`;

  if (!value.startsWith("#") || !isThemeHexColor(normalized)) {
    throw new TypeError(`${label} must be an opaque six-digit hex color`);
  }

  return normalized;
};

export const requireThemeName = (name: string): string => {
  if (name.trim().length === 0) {
    throw new TypeError("theme name must not be empty");
  }

  return name;
};

export const requireSystemProperty = (name: string): CssCustomPropertyName => {
  if (!systemPropertyPattern.test(name)) {
    throw new TypeError(`invalid system custom property name: ${name}`);
  }

  return cssCustomPropertyName(name);
};

export const requireComponentProperty = (
  name: string
): CssCustomPropertyName => {
  if (!componentPropertyPattern.test(name)) {
    throw new TypeError(`invalid component custom property name: ${name}`);
  }

  return cssCustomPropertyName(name);
};

export const requireSafeCssCustomValue = (
  value: string,
  label: string
): string => {
  if (
    value.trim().length === 0 ||
    unsafeCssValuePattern.test(value) ||
    cssCommentTokenPattern.test(value) ||
    hasControlCharacter(value) ||
    !hasBalancedCssTokens(value)
  ) {
    throw new TypeError(
      `unsafe or empty CSS custom property value for ${label}`
    );
  }

  return value;
};
