import { Switch } from "@ui-m3e-sdk/react/switch";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <div className="specimen-control-row">
    <label htmlFor="react-notifications">Project notifications</label>
    <Switch
      id="react-notifications"
      icons="selected"
      selectedIcon={<span data-ui-m3e-symbol="check" />}
    />
  </div>
);
