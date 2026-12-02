<script lang="ts">
  import { Navigation } from "@ui-m3e-sdk/svelte/navigation";

  const destinations = [
    { icon: "home", label: "Home", value: "Home" },
    { icon: "search", label: "Search", value: "Search" },
  ] as const;

  let destination = $state("Home");
</script>

<div class="specimen-demo">
  <Navigation
    defaultValue="Home"
    {destinations}
    label="Project navigation"
    onValueChange={(value) => { destination = value; }}
  />
  <output class="specimen-detail">Current destination: {destination}</output>
</div>
