<script lang="ts">
  import { Card } from "@ui-m3e-sdk/svelte/card";

  let pinned = $state(false);
</script>

<div class="specimen-demo">
  <Card
    aria-label="Pin project"
    aria-pressed={pinned}
    clickable
    onActivate={() => { pinned = !pinned; }}
    variant="elevated"
  >
    <span class="specimen-card-content">
      <strong>Project summary</strong>
      <span>Pin project</span>
    </span>
  </Card>
  <span aria-hidden="true" class="specimen-detail">
    {pinned ? "Project pinned" : "Project unpinned"}
  </span>
</div>
