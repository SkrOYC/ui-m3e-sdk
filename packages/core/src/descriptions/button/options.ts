import { markerAttributeName } from "../../theme/brands.js";
import type { MarkerAttributeName } from "../../theme/brands.js";
import type { ComponentOptionScalar } from "../schema.js";

export const buttonSizes = [
  "x-small",
  "small",
  "medium",
  "large",
  "x-large",
] as const;
export const buttonShapes = ["round", "square"] as const;
export const toggleValues = [false, true] as const;

export const optionAttribute = <
  const Name extends string,
  const Value extends ComponentOptionScalar,
>(
  option: Name,
  values: readonly Value[]
): {
  readonly option: Name;
  readonly attribute: MarkerAttributeName & `data-${Name}`;
  readonly values: readonly {
    readonly value: Value;
    readonly attribute: string;
  }[];
} => ({
  attribute: markerAttributeName(`data-${option}`),
  option,
  values: values.map((value) => ({ attribute: String(value), value })),
});

export const buttonAgentActions = [
  { description: "Activate the button.", name: "press", parameters: [] },
  {
    description: "Set the pressed state of a toggle.",
    name: "setPressed",
    parameters: [{ name: "pressed", required: true, type: "boolean" }],
  },
] as const;
