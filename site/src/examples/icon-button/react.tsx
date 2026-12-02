import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <IconButton
    aria-label="Add to favorites"
    icon={<span aria-hidden="true" data-ui-m3e-symbol="favorite" />}
    toggle
  />
);
