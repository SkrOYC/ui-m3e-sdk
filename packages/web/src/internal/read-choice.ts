import type {
  ComponentDescription,
  ComponentOptionNames,
  ComponentOptionValueFor,
} from "@ui-m3e-sdk/core/descriptions";
import { reportDiagnostic } from "@ui-m3e-sdk/core/diagnostics";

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
  const option = description.options.find((entry) => entry.name === name);
  const match = option?.values.find(
    (candidate): candidate is ComponentOptionValueFor<Description, Name> =>
      candidate === value
  );
  if (match === undefined && report) {
    reportDiagnostic("component.unknown-option-value", {
      component: description.name,
      option: name,
    });
  }
  return match;
};
