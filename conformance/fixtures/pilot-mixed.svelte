<script lang="ts">
  import { Button } from "@ui-m3e-sdk/svelte/button";
  import { IconButton } from "@ui-m3e-sdk/svelte/icon-button";
  import { mixedPilotCases, pilotGlyph } from "./pilot-cases.js";
</script>

{#snippet glyph()}
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d={pilotGlyph} />
  </svg>
{/snippet}

{#each mixedPilotCases.svelte as specimen (specimen.id)}
  {#if specimen.family === "button"}
    <Button {...specimen.attributes} id={specimen.id} toggle={specimen.toggle}>{specimen.label}</Button>
  {:else}
    <IconButton {...specimen.attributes} id={specimen.id} toggle={specimen.toggle} icon={glyph} />
  {/if}
{/each}
