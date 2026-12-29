import type {
  ComponentDescription,
  ComponentOptionNames,
  ComponentOptionValueFor,
} from "@ui-m3e-sdk/core/descriptions";
import { readComponentOption } from "@ui-m3e-sdk/core/descriptions/adapter";

export const readChoice = <
  Description extends ComponentDescription,
  Name extends ComponentOptionNames<Description>,
>(
  host: Element,
  description: Description,
  name: Name,
  report = true
): ComponentOptionValueFor<Description, Name> | undefined => {
  const value = host.getAttribute(name);
  if (value === null) {
    return undefined;
  }
  return readComponentOption(description, name, value, report);
};
