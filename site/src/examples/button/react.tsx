import { Button } from "@ui-m3e-sdk/react/button";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <Button
    leadingIcon={<span aria-hidden="true" data-ui-m3e-symbol="notifications" />}
    size="medium"
    toggle
    variant="filled"
  >
    Follow project
  </Button>
);
