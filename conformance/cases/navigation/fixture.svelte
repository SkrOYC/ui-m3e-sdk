<!--
/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
-->

<script lang="ts">
  import type { NavigationOptions } from "../../../packages/core/src/behaviors/navigation/navigation.js";
  import { Navigation } from "../../../packages/svelte/src/navigation/index.js";

  import type { NavigationScenario } from "./shared.js";
  import { closeLabel, confirmation, drawerId, drawerLabel, expandedLabel, fixtureOptions, navigationLabel, openLabel } from "./shared.js";

  interface Props extends NavigationOptions {
    readonly scenario?: NavigationScenario;
  }

  let { scenario = "default", onValueChange }: Props = $props();
  let expanded = $state(false);
  const options = $derived(fixtureOptions(scenario));
  let value = $state("home");
  const select: NavigationOptions["onValueChange"] = (next, details) => {
    onValueChange?.(next, details);
    if (!details.canceled) {
      value = next;
    }
  };
</script>

{#snippet header()}
  {#if scenario === "standard"}
    <button type="button" aria-label="Toggle rail" aria-expanded={expanded} onclick={() => { expanded = !expanded; }}>☰</button>
  {:else}
    <button type="button" data-close-nav="" aria-label={closeLabel}>×</button>
  {/if}
  <button type="button" data-compose="" aria-label="Compose">
    <span aria-hidden="true">+</span>
    <span data-compose-label="">Compose</span>
  </button>
{/snippet}

{#if scenario === "paired"}
  <Navigation {...options} label={navigationLabel} {value} onValueChange={select}>
    {#snippet header()}
      <button type="button" data-open-nav="" aria-label={openLabel} aria-haspopup="dialog" aria-controls={drawerId}>☰</button>
    {/snippet}
  </Navigation>
  <dialog id={drawerId} data-ui-m3e="navigation-modal" aria-label={drawerLabel}>
    <Navigation destinations={options.destinations} layout="expanded-rail" label={expandedLabel} {value} onValueChange={select}>
      {#snippet header()}
        <button type="button" data-close-nav="" aria-label={closeLabel}>×</button>
      {/snippet}
    </Navigation>
  </dialog>
{:else}
  <Navigation
    {...options}
    label={navigationLabel}
    layout={scenario === "standard" ? (expanded ? "expanded-rail" : "rail") : options.layout}
    header={scenario === "standard" || scenario === "modal" ? header : undefined}
    data-agent-confirm={confirmation}
    {onValueChange}
  />
{/if}
