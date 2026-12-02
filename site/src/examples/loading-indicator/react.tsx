import { LoadingIndicator } from "@ui-m3e-sdk/react/loading-indicator";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <div className="specimen-indicators">
    <div>
      <LoadingIndicator label="Uncontained upload" />
      <span aria-hidden="true" className="specimen-detail">
        Uncontained
      </span>
    </div>
    <div>
      <LoadingIndicator contained label="Contained upload" />
      <span aria-hidden="true" className="specimen-detail">
        Contained
      </span>
    </div>
  </div>
);
