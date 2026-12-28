<!--/**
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
  import {
    groupHostAttributes,
    iconPaths,
    itemAccessibleName,
    itemAttributes,
  } from "./shared.js";
  import type { ButtonGroupProps, GroupItem } from "./shared.js";

  let { group }: { group: ButtonGroupProps } = $props();

  const surfacePart = (item: GroupItem): string =>
    item.kind === "icon" ? "icon-button-surface" : "button-surface";

  const buttonAttributes = (
    props: ButtonGroupProps,
    item: GroupItem,
    index: number
  ): Record<string, string | number | boolean | undefined> => {
    const { tabindex, disabled, ...rest } = itemAttributes(props, item, index);
    return {
      ...rest,
      disabled: disabled !== undefined,
      tabindex: Number(tabindex),
    };
  };
</script>

<svelte:element this={"ui-m3e-button-group"} {...groupHostAttributes(group)}>
  {#each group.items as item, index (item.id)}
    <button {...buttonAttributes(group, item, index)}>
      <span data-ui-m3e={surfacePart(item)}>
        {#if item.kind === "icon"}
          {#if item.icon !== undefined}
            <span aria-hidden="true" data-ui-m3e="icon-button-icon">
              <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                <path d={iconPaths[item.icon]}></path>
              </svg>
            </span>
          {/if}
        {:else}
          {#if item.icon !== undefined}
            <span aria-hidden="true" data-ui-m3e="button-leading-icon">
              <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                <path d={iconPaths[item.icon]}></path>
              </svg>
            </span>
          {/if}
          <span data-ui-m3e="button-label">
            {item.label ?? itemAccessibleName(item)}
          </span>
        {/if}
      </span>
    </button>
  {/each}
</svelte:element>
