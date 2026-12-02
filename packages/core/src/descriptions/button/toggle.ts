import { reportDiagnostic } from "../../diagnostics/index.js";
import { buttonDescription } from "./description.js";
import type { ButtonOptions } from "./description.js";

export const buttonUsesToggle = ({ toggle, variant }: ButtonOptions): boolean =>
  toggle === true && variant !== "text";

export const reportTextToggle = (options: ButtonOptions): void => {
  if (options.toggle === true && !buttonUsesToggle(options)) {
    reportDiagnostic(buttonDescription.rules[0].reportId);
  }
};
