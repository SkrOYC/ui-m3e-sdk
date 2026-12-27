declare const cssCustomPropertyNameBrand: unique symbol;
declare const markerAttributeNameBrand: unique symbol;

export type CssCustomPropertyName = `--${string}` & {
  readonly [cssCustomPropertyNameBrand]: true;
};

export type MarkerAttributeName = `data-${string}` & {
  readonly [markerAttributeNameBrand]: true;
};

const cssCustomPropertyNamePattern = /^--[A-Za-z_][A-Za-z\d_-]*$/u;
const markerAttributeNamePattern = /^data-[a-z][a-z\d]*(?:-[a-z\d]+)*$/u;

const isCssCustomPropertyName = (
  value: string
): value is CssCustomPropertyName => cssCustomPropertyNamePattern.test(value);

const isMarkerAttributeName = (value: string): value is MarkerAttributeName =>
  markerAttributeNamePattern.test(value);

export const cssCustomPropertyName = <const Name extends string>(
  value: Name
): CssCustomPropertyName & Name => {
  if (!isCssCustomPropertyName(value)) {
    throw new TypeError(`invalid CSS custom property name: ${value}`);
  }

  return value;
};

export const markerAttributeName = <const Name extends string>(
  value: Name
): MarkerAttributeName & Name => {
  if (!isMarkerAttributeName(value)) {
    throw new TypeError(`invalid marker attribute name: ${value}`);
  }

  return value;
};
