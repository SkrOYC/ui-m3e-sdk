<script lang="ts">
  import { Dialog, DialogAction } from "@ui-m3e-sdk/svelte/dialog";

  let visibility = $state("Private");
</script>

{#snippet trigger()}Change visibility{/snippet}
{#snippet title()}Project visibility{/snippet}
{#snippet body()}A public project is visible to anyone with its link.{/snippet}
{#snippet actions()}
  <DialogAction value="Private">Set private</DialogAction>
  <DialogAction value="Public">Set public</DialogAction>
{/snippet}

<div class="specimen-demo">
  <Dialog
    {trigger}
    onOpenChange={(open, { returnValue }) => {
      if (!open && typeof returnValue === "string") {
        visibility = returnValue;
      }
    }}
    parts={[
      { key: "title", part: "headline", content: title },
      { key: "body", part: "body", content: body },
      { key: "actions", part: "actions", content: actions },
    ]}
  />
  <output class="specimen-detail">Visibility: {visibility}</output>
</div>
