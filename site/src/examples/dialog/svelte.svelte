<script lang="ts">
  import { Dialog, DialogAction } from "@ui-m3e-sdk/svelte/dialog";
</script>

{#snippet trigger()}Share{/snippet}
{#snippet title()}Share project{/snippet}
{#snippet body()}Choose who can see this project.{/snippet}
{#snippet actions()}<DialogAction value="cancel">Cancel</DialogAction>{/snippet}

<Dialog
  {trigger}
  parts={[
    { key: "title", part: "headline", content: title },
    { key: "body", part: "body", content: body },
    { key: "actions", part: "actions", content: actions },
  ]}
/>
