<script lang="ts">
  import { TextField } from "@ui-m3e-sdk/svelte/text-field";
</script>

<div class="specimen-demo">
  <div class="specimen-demo">
    <span class="specimen-detail">Filled</span>
    <TextField
      defaultValue="Atlas"
      id="svelte-project-name"
      label="Project name"
      maxLength={24}
      name="project-name"
      showCharacterCount
      supportingText="Shown in the project list"
      variant="filled"
    />
  </div>
  <div class="specimen-demo">
    <span class="specimen-detail">Outlined</span>
    <TextField
      defaultValue="ATLAS"
      id="svelte-project-code"
      label="Project code"
      maxLength={24}
      name="project-code"
      showCharacterCount
      supportingText="Shown in the project list"
      variant="outlined"
    />
  </div>
</div>
