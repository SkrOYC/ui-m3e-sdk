import { Dialog, DialogAction } from "@ui-m3e-sdk/react/dialog";
import type { ReactElement } from "react";

export const Example = (): ReactElement => (
  <Dialog
    trigger="Share"
    parts={[
      { key: "title", part: "headline", content: "Share project" },
      {
        key: "body",
        part: "body",
        content: "Choose who can see this project.",
      },
      {
        key: "actions",
        part: "actions",
        content: <DialogAction value="cancel">Cancel</DialogAction>,
      },
    ]}
  />
);
