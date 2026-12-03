<script lang="ts">
  import { Button } from "@ui-m3e-sdk/svelte/button";
</script>

{#snippet notifications()}
  <span aria-hidden="true" data-ui-m3e-symbol="notifications"></span>
{/snippet}

<Button leadingIcon={notifications} size="medium" toggle variant="filled">
  Follow project
</Button>
