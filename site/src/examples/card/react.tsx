import { Card } from "@ui-m3e-sdk/react/card";
import type { ReactElement } from "react";
import { useState } from "react";

export const Example = (): ReactElement => {
  const [pinned, setPinned] = useState(false);

  return (
    <div className="specimen-demo">
      <Card
        aria-label="Pin project"
        aria-pressed={pinned}
        clickable
        onActivate={() => {
          setPinned((previous) => !previous);
        }}
        variant="elevated"
      >
        <span className="specimen-card-content">
          <strong>Project summary</strong>
          <span>Pin project</span>
        </span>
      </Card>
      <span aria-hidden="true" className="specimen-detail">
        {pinned ? "Project pinned" : "Project unpinned"}
      </span>
    </div>
  );
};
