import { Dialog, DialogAction } from "@ui-m3e-sdk/react/dialog";
import type { ReactElement } from "react";
import { useState } from "react";

export const Example = (): ReactElement => {
  const [visibility, setVisibility] = useState("Private");

  return (
    <div className="specimen-demo">
      <Dialog
        trigger="Change visibility"
        onOpenChange={(open, { returnValue }) => {
          if (!open && typeof returnValue === "string") {
            setVisibility(returnValue);
          }
        }}
        parts={[
          { key: "title", part: "headline", content: "Project visibility" },
          {
            key: "body",
            part: "body",
            content: "A public project is visible to anyone with its link.",
          },
          {
            key: "actions",
            part: "actions",
            content: (
              <>
                <DialogAction value="Private">Set private</DialogAction>
                <DialogAction value="Public">Set public</DialogAction>
              </>
            ),
          },
        ]}
      />
      <output className="specimen-detail">Visibility: {visibility}</output>
    </div>
  );
};
