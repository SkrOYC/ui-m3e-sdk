import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <div className="specimen-control-row">
    <IconButton
      aria-label="Favorite project"
      icon={
        <span
          aria-hidden="true"
          className="specimen-favorite"
          data-ui-m3e-symbol="favorite"
        />
      }
      size="medium"
      toggle
      variant="filled"
    />
    <span>River study</span>
  </div>
);
