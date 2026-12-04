<!--
Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->

<script lang="ts">
  import TextField from "../../../packages/svelte/src/text-field/text-field.svelte";

  import { currencyField, disabledAffixField, fixedAreas, frameworkFixtureFields, longFields, stateMatrix } from "./fields.js";

  let { expressive = false, locale, ssrStates = false }: { readonly expressive?: boolean; readonly locale?: string; readonly ssrStates?: boolean } = $props();
</script>

{#snippet errorIndicator()}<span role="img" aria-label="Error" data-ui-m3e-symbol="error"></span>{/snippet}
{#snippet leadingIcon()}<span data-ui-m3e-symbol="person"></span>{/snippet}
{#snippet trailingIcon()}<span data-ui-m3e-symbol="info"></span>{/snippet}

{#if expressive}
  {#each stateMatrix as field (field.id)}
    <TextField {...field} trailingAdornment={"invalid" in field ? errorIndicator : undefined} />
  {/each}
  {#each fixedAreas as field (field.id)}
    <TextField {...field} />
  {/each}
  <TextField {...currencyField}>
    {#snippet trailingAdornment()}<button type="button" aria-label="Clear amount" data-clear-amount><span data-ui-m3e-symbol="cancel"></span></button>{/snippet}
  </TextField>
  <TextField {...disabledAffixField} />
  {#each longFields as field, position (field.id)}
    <TextField {...field} leadingIcon={position === 0 ? leadingIcon : undefined} trailingIcon={position === 1 ? trailingIcon : undefined} />
  {/each}
{:else}
  {#each frameworkFixtureFields(ssrStates) as field (field.id)}
    <TextField {...field} {locale} {leadingIcon} {trailingIcon} />
  {/each}
{/if}
