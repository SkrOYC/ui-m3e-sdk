<script lang="ts">
  import { Switch } from "@ui-m3e-sdk/svelte/switch";
</script>

{#snippet check()}
  <span data-ui-m3e-symbol="check"></span>
{/snippet}

<div class="specimen-control-row">
  <label for="svelte-notifications">Project notifications</label>
  <Switch id="svelte-notifications" icons="selected" selectedIcon={check} />
</div>
