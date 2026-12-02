import { Button } from "@ui-m3e-sdk/react/button";
import { Card } from "@ui-m3e-sdk/react/card";
import { Dialog, DialogAction } from "@ui-m3e-sdk/react/dialog";
import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import { LoadingIndicator } from "@ui-m3e-sdk/react/loading-indicator";
import { Menu } from "@ui-m3e-sdk/react/menu";
import { Navigation } from "@ui-m3e-sdk/react/navigation";
import { Switch } from "@ui-m3e-sdk/react/switch";
import { TextField } from "@ui-m3e-sdk/react/text-field";
import { useEffect } from "react";
import type { ReactElement } from "react";

import { destinations, menuItems } from "./specimens.js";

export const ReactFixture = ({
  onReady,
}: {
  readonly onReady?: () => void;
}): ReactElement => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      <Button toggle variant="filled">
        Pin project
      </Button>
      <IconButton
        aria-label="Add to favorites"
        icon={<span aria-hidden="true" data-ui-m3e-symbol="favorite" />}
        toggle
      />
      <Switch aria-label="Notifications" />
      <TextField id="react-project-name" label="Project name" name="project" />
      <Card variant="outlined">Project summary</Card>
      <Dialog
        parts={[
          { key: "headline", part: "headline", content: "Share project" },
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
        trigger="Share"
      />
      <Menu items={menuItems} label="Project actions" />
      <LoadingIndicator label="Uploading" value={0.5} />
      <Navigation destinations={destinations} label="Project navigation" />
    </>
  );
};
