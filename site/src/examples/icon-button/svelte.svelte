<script lang="ts">
  import { IconButton } from "@ui-m3e-sdk/svelte/icon-button";
</script>

{#snippet favorite()}
  <span aria-hidden="true" class="specimen-favorite" data-ui-m3e-symbol="favorite"></span>
{/snippet}

<div class="specimen-control-row">
  <IconButton aria-label="Favorite project" icon={favorite} size="medium" toggle variant="filled" />
  <span>River study</span>
</div>
