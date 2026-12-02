<script lang="ts">
  import { IconButton } from "@ui-m3e-sdk/svelte/icon-button";
</script>

{#snippet favorite()}
  <span aria-hidden="true" data-ui-m3e-symbol="favorite"></span>
{/snippet}

<IconButton aria-label="Add to favorites" icon={favorite} toggle />
