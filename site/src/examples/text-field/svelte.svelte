<script lang="ts">
  import { TextField } from "@ui-m3e-sdk/svelte/text-field";
</script>

<TextField
  id="svelte-project"
  label="Project name"
  maxLength={24}
  name="project"
  showCharacterCount
  supportingText="Shown in the project list"
  variant="outlined"
/>
