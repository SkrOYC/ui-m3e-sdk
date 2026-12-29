import {
  reportDiagnostic,
  uiM3eAttributePrefix,
} from "../diagnostics/index.js";
import { markerAttributeName } from "../theme/brands.js";
import type { MarkerAttributeName } from "../theme/brands.js";
import type {
  AdapterOptionsFor,
  ComponentOptionNames,
  ComponentOptionValueFor,
} from "./parity.js";
import type { ComponentDescription } from "./schema.js";

interface PartAttributes {
  [name: MarkerAttributeName]: string | undefined;
  [uiM3eAttributePrefix]: string;
}

export const readComponentOption = <
  Description extends Pick<ComponentDescription, "name" | "options">,
  Name extends ComponentOptionNames<Description>,
>(
  description: Description,
  name: Name,
  value: unknown,
  report = true
): ComponentOptionValueFor<Description, Name> | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const option = description.options.find((entry) => entry.name === name);
  const match = option?.values.find(
    (candidate): candidate is ComponentOptionValueFor<Description, Name> =>
      Object.is(candidate, value)
  );
  if (match === undefined && report && option !== undefined) {
    reportDiagnostic("component.unknown-option-value", {
      component: description.name,
      option: option.name,
    });
  }
  return match;
};

export const readComponentOptions = <
  Description extends Pick<ComponentDescription, "name" | "options">,
>(
  description: Description,
  props: AdapterOptionsFor<NoInfer<Description>>
): AdapterOptionsFor<Description> => {
  const options = { ...props };
  const values: Record<string, unknown> = options;
  for (const { name } of description.options) {
    if (Object.hasOwn(values, name)) {
      values[name] = readComponentOption(description, name, values[name]);
    }
  }
  return options;
};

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

    let resolved: unknown = readComponentOption(
      description,
      attribute.option,
      provided.get(attribute.option)
    );
    if (resolved === undefined) {
      resolved = description.options.find(
        (option) => option.name === attribute.option
      )?.default;
    }
    const serialized = attribute.values.find((entry) =>
      Object.is(entry.value, resolved)
    );

    if (serialized === undefined) {
      throw new TypeError(
        `missing attribute value for ${attribute.option} on ${description.name}`
      );
    }

    attributes[markerAttributeName(attribute.attribute)] = serialized.attribute;
  }

  return attributes;
};
