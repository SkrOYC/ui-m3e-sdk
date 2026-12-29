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

<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { NavigationDestination, NavigationOptions } from "@ui-m3e-sdk/core/behaviors/navigation";

  export interface NavigationProps extends NavigationOptions {
    readonly destinations: readonly NavigationDestination[];
    readonly label: string;
    readonly header?: Snippet;
    readonly secondaryLabel?: string;
    readonly "data-agent-confirm"?: string;
  }
</script>

<script lang="ts">
  import { createParts } from "@ui-sdk/svelte/primitive";

  import { navigationPrimitive } from "@ui-m3e-sdk/core/behaviors/navigation";
  import { componentPartAttributes, readComponentOptions } from "@ui-m3e-sdk/core/descriptions/adapter";
  import { navigationDescription } from "@ui-m3e-sdk/core/descriptions/navigation";

  const { Root, Item } = createParts(navigationPrimitive, { root: "nav", item: "button" });
  const indicator = componentPartAttributes(navigationDescription, "indicator");
  const icon = componentPartAttributes(navigationDescription, "icon");
  const headerPart = componentPartAttributes(navigationDescription, "header");
  const heading = componentPartAttributes(navigationDescription, "secondary-label");
  const activeIcon = componentPartAttributes(navigationDescription, "active-icon");
  const badge = componentPartAttributes(navigationDescription, "badge");
  const text = componentPartAttributes(navigationDescription, "label");

  let { destinations, label, header, secondaryLabel, defaultValue, value = $bindable(), value: ownerValue, onValueChange, "data-agent-confirm": confirmation, ...appearance }: NavigationProps = $props();
</script>

<Root {...readComponentOptions(navigationDescription, appearance)} aria-label={label} data-agent-confirm={confirmation} defaultValue={ownerValue === undefined ? defaultValue ?? destinations[0]?.value : undefined} bind:value={() => ownerValue, (next) => { value = next; }} {onValueChange}>
  {#if header}<div {...headerPart}>{@render header()}</div>{/if}
  {#each destinations as destination, index (destination.value)}
    {#if destination.secondary && !destinations[index - 1]?.secondary && secondaryLabel !== undefined}<div {...heading}>{secondaryLabel}</div>{/if}
    <Item badgeLabel={destination.badgeLabel} secondary={destination.secondary} label={destination.label} value={destination.value}>
      <span {...indicator} aria-hidden="true"></span>
      <span {...icon} aria-hidden="true" data-ui-m3e-symbol={destination.icon}></span>
      {#if destination.activeIcon !== undefined}<span {...activeIcon} aria-hidden="true" data-ui-m3e-symbol={destination.activeIcon}></span>{/if}
      {#if destination.badge !== undefined}<span {...badge} aria-hidden="true">{destination.badge}</span>{/if}
      <span {...text}>{destination.label}</span>
    </Item>
  {/each}
</Root>
