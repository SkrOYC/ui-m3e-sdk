import { TextField } from "@ui-m3e-sdk/react/text-field";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <TextField
    id="react-project"
    label="Project name"
    maxLength={24}
    name="project"
    showCharacterCount
    supportingText="Shown in the project list"
    variant="outlined"
  />
);
