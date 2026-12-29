import {
  reportDiagnostic,
  uiM3eAttributePrefix,
} from "../diagnostics/index.js";
import { markerAttributeName } from "../theme/brands.js";
import type { MarkerAttributeName } from "../theme/brands.js";
import type { AdapterOptionsFor } from "./parity.js";
import type { ComponentDescription } from "./schema.js";

interface PartAttributes {
  [name: MarkerAttributeName]: string | undefined;
  [uiM3eAttributePrefix]: string;
}

export const componentPartAttributes = <
  const Description extends Pick<
    ComponentDescription,
    "name" | "options" | "attributes" | "parts"
  >,
>(
  description: Description,
  partName: Description["parts"][number]["name"],
  options?: AdapterOptionsFor<NoInfer<Description>>
): Readonly<PartAttributes> => {
  const part = description.parts.find(
    (candidate) => candidate.name === partName
  );
  if (part === undefined) {
    throw new TypeError(`unknown part ${partName} for ${description.name}`);
  }

  if (part.root !== true) {
    return { [uiM3eAttributePrefix]: part.marker };
  }

  const provided = new Map<string, unknown>(Object.entries(options ?? {}));
  const attributes: PartAttributes = { [uiM3eAttributePrefix]: part.marker };

  for (const attribute of description.attributes) {
    if (attribute.attribute === uiM3eAttributePrefix) {
      throw new TypeError(
        `option ${attribute.option} cannot use the part marker`
      );
    }

    const option = description.options.find(
      (candidate) => candidate.name === attribute.option
    );
    const findValue = (value: unknown) =>
      attribute.values.find((entry) => Object.is(entry.value, value));
    const value = provided.get(attribute.option);
    const match = findValue(value);
    if (value !== undefined && match === undefined && option !== undefined) {
      reportDiagnostic("component.unknown-option-value", {
        component: description.name,
        option: option.name,
      });
    }
    const serialized = match ?? findValue(option?.default);

    if (serialized === undefined) {
      throw new TypeError(
        `missing attribute value for ${attribute.option} on ${description.name}`
      );
    }

    attributes[markerAttributeName(attribute.attribute)] = serialized.attribute;
  }

  return attributes;
};
