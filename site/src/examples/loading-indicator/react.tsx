import { LoadingIndicator } from "@ui-m3e-sdk/react/loading-indicator";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <LoadingIndicator label="Uploading" value={0.5} />
);
