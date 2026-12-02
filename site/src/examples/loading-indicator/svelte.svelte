<script lang="ts">
  import { LoadingIndicator } from "@ui-m3e-sdk/svelte/loading-indicator";
</script>

<div class="specimen-indicators">
  <div>
    <LoadingIndicator label="Uncontained upload" />
    <span aria-hidden="true" class="specimen-detail">Uncontained</span>
  </div>
  <div>
    <LoadingIndicator contained label="Contained upload" />
    <span aria-hidden="true" class="specimen-detail">Contained</span>
  </div>
</div>
