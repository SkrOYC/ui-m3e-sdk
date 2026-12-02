<script lang="ts">
  import { Menu } from "@ui-m3e-sdk/svelte/menu";

  const items = [
    { kind: "action", label: "Copy", value: "copy" },
    { kind: "action", label: "Rename", value: "rename" },
  ] as const;
</script>

<Menu {items} label="Project actions" />
