<script lang="ts">
  import { Button } from "@ui-m3e-sdk/svelte/button";
  import { Card } from "@ui-m3e-sdk/svelte/card";
  import { Dialog, DialogAction } from "@ui-m3e-sdk/svelte/dialog";
  import { IconButton } from "@ui-m3e-sdk/svelte/icon-button";
  import { LoadingIndicator } from "@ui-m3e-sdk/svelte/loading-indicator";
  import { Menu } from "@ui-m3e-sdk/svelte/menu";
  import { Navigation } from "@ui-m3e-sdk/svelte/navigation";
  import { Switch } from "@ui-m3e-sdk/svelte/switch";
  import { TextField } from "@ui-m3e-sdk/svelte/text-field";

  import { destinations, menuItems } from "./specimens.js";
</script>

{#snippet favorite()}<span aria-hidden="true" data-ui-m3e-symbol="favorite"></span>{/snippet}
{#snippet trigger()}Share{/snippet}
{#snippet headline()}Share project{/snippet}
{#snippet body()}Choose who can see this project.{/snippet}
{#snippet actions()}<DialogAction value="cancel">Cancel</DialogAction>{/snippet}

<Button toggle variant="filled">Pin project</Button>
<IconButton aria-label="Add to favorites" icon={favorite} toggle />
<Switch aria-label="Notifications" />
<TextField id="svelte-project-name" label="Project name" name="project" />
<Card variant="outlined">Project summary</Card>
<Dialog
  parts={[
    { key: "headline", part: "headline", content: headline },
    { key: "body", part: "body", content: body },
    { key: "actions", part: "actions", content: actions },
  ]}
  {trigger}
/>
<Menu items={menuItems} label="Project actions" />
<LoadingIndicator label="Uploading" value={0.5} />
<Navigation {destinations} label="Project navigation" />
