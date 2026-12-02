<script lang="ts">
  import { Navigation } from "@ui-m3e-sdk/svelte/navigation";

  const destinations = [
    { icon: "home", label: "Home", value: "home" },
    { icon: "search", label: "Search", value: "search" },
  ] as const;
</script>

<Navigation {destinations} label="Project navigation" />
