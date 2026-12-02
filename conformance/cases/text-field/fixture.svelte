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

  import { frameworkFixtureFields } from "./fields.js";

  let { locale, ssrStates = false }: { readonly locale?: string; readonly ssrStates?: boolean } = $props();
</script>

{#each frameworkFixtureFields(ssrStates) as field ("id" in field ? field.id : field.label)}
  <TextField {...field} {locale}>
    {#snippet leadingIcon()}<span data-ui-m3e-symbol="person"></span>{/snippet}
    {#snippet trailingIcon()}<span data-ui-m3e-symbol="info"></span>{/snippet}
  </TextField>
{/each}
