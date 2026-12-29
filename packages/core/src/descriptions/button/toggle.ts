import { reportDiagnostic } from "../../diagnostics/index.js";
import { readComponentOption } from "../adapter.js";
import { buttonDescription } from "./description.js";
import type { ButtonOptions } from "./description.js";

export const buttonUsesToggle = ({ toggle, variant }: ButtonOptions): boolean =>
  readComponentOption(buttonDescription, "toggle", toggle) === true &&
  variant !== "text";

export const reportTextToggle = (options: ButtonOptions): void => {
  if (options.toggle === true && !buttonUsesToggle(options)) {
    reportDiagnostic(buttonDescription.rules[0].reportId);
  }
};
