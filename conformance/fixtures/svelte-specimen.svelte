<script lang="ts">
  import { Button } from "@ui-sdk/svelte/button";
  import { fixtureLabel } from "./shared.js";

  let count = $state(0);

  const recordPress = () => {
    count += 1;
  };
</script>

<Button class="specimen" data-count={count} onclick={recordPress}>{fixtureLabel}</Button>
