import { TextField } from "@ui-m3e-sdk/react/text-field";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <div className="specimen-demo">
    <div className="specimen-demo">
      <span className="specimen-detail">Filled</span>
      <TextField
        defaultValue="Atlas"
        id="react-project-name"
        label="Project name"
        maxLength={24}
        name="project-name"
        showCharacterCount
        supportingText="Shown in the project list"
        variant="filled"
      />
    </div>
    <div className="specimen-demo">
      <span className="specimen-detail">Outlined</span>
      <TextField
        defaultValue="ATLAS"
        id="react-project-code"
        label="Project code"
        maxLength={24}
        name="project-code"
        showCharacterCount
        supportingText="Shown in the project list"
        variant="outlined"
      />
    </div>
  </div>
);
