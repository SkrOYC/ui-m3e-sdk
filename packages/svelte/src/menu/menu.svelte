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
  import type {
    MenuIconPosition,
    MenuItemContent,
    MenuOptions,
  } from "../../../core/src/descriptions/menu/options.js";

  export interface MenuProps extends MenuOptions {
    readonly icon?: Snippet<[MenuItemContent, MenuIconPosition]>;
  }
</script>

<script lang="ts">
  import {
    Menu as FoundationMenu,
    MenuCheckboxItem,
    MenuContent,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuTrigger,
  } from "@ui-sdk/svelte/menu";

  import { menuParts } from "../../../core/src/descriptions/menu/parts.js";

  let {
    label,
    items,
    icon,
    open = $bindable(),
    defaultOpen,
    onAction,
    onCheckedChange,
    onOpenChange,
    onValueChange,
  }: MenuProps = $props();
</script>

{#snippet itemIcon(item: MenuItemContent, position: MenuIconPosition)}
  {@const name = position === "leading" ? item.leadingIcon : item.trailingIcon}
  {#if name !== undefined}
    <span
      {...(position === "leading" ? menuParts.leadingIcon : menuParts.trailingIcon)}
      aria-hidden="true"
      data-ui-m3e-symbol={name}
    >
      {@render icon?.(item, position)}
    </span>
  {/if}
{/snippet}

{#snippet itemContent(item: MenuItemContent)}
  {@render itemIcon(item, "leading")}
  <span {...menuParts.label}>{item.label}</span>
  {@render itemIcon(item, "trailing")}
{/snippet}

<div {...menuParts.root}>
  <FoundationMenu
    bind:open
    {defaultOpen}
    {onAction}
    {onCheckedChange}
    {onOpenChange}
    {onValueChange}
  >
    <MenuTrigger {...menuParts.trigger}>{label}</MenuTrigger>
    <MenuContent {...menuParts.content} aria-label={label} keepMounted>
      {#each items as item (item.value)}
        {#if item.kind === "divider"}
          <MenuSeparator {...menuParts.divider} />
        {:else if item.kind === "radio-group"}
          <MenuRadioGroup
            {...menuParts.group}
            name={item.value}
            aria-label={item.label}
            defaultValue={item.defaultValue}
          >
            {#each item.items as choice (choice.value)}
              <MenuRadioItem
                {...menuParts.item}
                value={choice.value}
                label={choice.label}
                disabled={choice.disabled}
                data-agent-confirm={choice["data-agent-confirm"]}
              >
                {@render itemContent(choice)}
              </MenuRadioItem>
            {/each}
          </MenuRadioGroup>
        {:else if item.kind === "checkbox"}
          <MenuCheckboxItem
            {...menuParts.item}
            value={item.value}
            label={item.label}
            disabled={item.disabled}
            data-agent-confirm={item["data-agent-confirm"]}
            defaultChecked={item.defaultChecked}
          >
            {@render itemContent(item)}
          </MenuCheckboxItem>
        {:else}
          <MenuItem
            {...menuParts.item}
            value={item.value}
            label={item.label}
            disabled={item.disabled}
            data-agent-confirm={item["data-agent-confirm"]}
          >
            {@render itemContent(item)}
          </MenuItem>
        {/if}
      {/each}
    </MenuContent>
  </FoundationMenu>
</div>
