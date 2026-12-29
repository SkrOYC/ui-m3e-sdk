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
    MenuEntry,
    MenuIconPosition,
    MenuItemContent,
    MenuOptions,
  } from "@ui-m3e-sdk/core/descriptions/menu";

  export interface MenuProps extends MenuOptions {
    readonly icon?: Snippet<[MenuItemContent, MenuIconPosition]>;
  }
</script>

<script lang="ts">
  import { onMount, untrack } from "svelte";
  import {
    Menu as FoundationMenu,
    MenuCheckboxItem,
    MenuContent,
    MenuContextTrigger,
    MenuGroup,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
  } from "@ui-sdk/svelte/menu";

  import {
    menuContextKeyDown,
    menuItemTextAttributes,
    menuParts,
    menuRootAttributes,
    attachMenuPress,
    observeMenuInitialClose,
  } from "@ui-m3e-sdk/core/descriptions/menu";

  let {
    label,
    items,
    icon,
    variant,
    motion,
    invoker,
    open = $bindable(),
    defaultOpen,
    onAction,
    onCheckedChange,
    onOpenChange,
    onValueChange,
  }: MenuProps = $props();
  let initiallyOpen = $state(untrack(() => open ?? defaultOpen ?? false));
  let root: HTMLDivElement;
  onMount(() => attachMenuPress(root));
  onMount(() => {
    if (initiallyOpen) {
      return observeMenuInitialClose(root, () => {
        initiallyOpen = false;
      });
    }
  });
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

{#snippet itemContent(item: MenuItemContent, checkable = false, submenu = false)}
  {#if checkable}
    <span {...menuParts.checkmark} aria-hidden="true">✓</span>
  {/if}
  {@render itemIcon(item, "leading")}
  <span {...menuParts.text}>
    <span {...menuParts.label}>{item.label}</span>
    {#if item.supportingText !== undefined}
      <span {...menuParts.supportingText}>{item.supportingText}</span>
    {/if}
  </span>
  {#if item.badge !== undefined}
    <span {...menuParts.badge}>{item.badge}</span>
  {/if}
  {#if item.trailingText !== undefined}
    <span {...menuParts.trailingText} aria-hidden="true">{item.trailingText}</span>
  {/if}
  {@render itemIcon(item, "trailing")}
  {#if submenu && item.trailingIcon === undefined}
    <span {...menuParts.trailingIcon} aria-hidden="true" data-menu-submenu-arrow=""></span>
  {/if}
{/snippet}

{#snippet entries(menuItems: readonly MenuEntry[])}
  {#each menuItems as item (item.value)}
    {#if item.kind === "divider"}
      <MenuSeparator {...menuParts.divider} />
    {:else if item.kind === "radio-group"}
      <MenuRadioGroup
        {...menuParts.group}
        name={item.value}
        aria-label={item.label}
        defaultValue={item.defaultValue}
      >
        {#if item.showLabel}
          <div {...menuParts.groupLabel} aria-hidden="true">{item.label}</div>
        {/if}
        {#each item.items as choice (choice.value)}
          <MenuRadioItem
            {...menuParts.item}
            {...menuItemTextAttributes(choice)}
            value={choice.value}
            label={choice.label}
            disabled={choice.disabled}
            data-agent-confirm={choice["data-agent-confirm"]}
          >
            {@render itemContent(choice, true)}
          </MenuRadioItem>
        {/each}
      </MenuRadioGroup>
    {:else if item.kind === "group"}
      <MenuGroup {...menuParts.group} aria-label={item.label}>
        <div {...menuParts.groupLabel} aria-hidden="true">{item.label}</div>
        {@render entries(item.items)}
      </MenuGroup>
    {:else if item.kind === "submenu"}
      <div {...menuParts.submenu} role="none">
        <MenuSub>
          <MenuSubTrigger
            {...menuParts.submenuTrigger}
            {...menuItemTextAttributes(item)}
            disabled={item.disabled}
            data-agent-confirm={item["data-agent-confirm"]}
          >
            {@render itemContent(item, false, true)}
          </MenuSubTrigger>
          <MenuSubContent
          {...menuParts.content}
          aria-label={item.label}
          keepMounted
        >
            {@render entries(item.items)}
          </MenuSubContent>
        </MenuSub>
      </div>
    {:else if item.kind === "checkbox"}
      <MenuCheckboxItem
        {...menuParts.item}
        {...menuItemTextAttributes(item)}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        data-agent-confirm={item["data-agent-confirm"]}
        defaultChecked={item.defaultChecked}
      >
        {@render itemContent(item, true)}
      </MenuCheckboxItem>
    {:else}
      <MenuItem
        {...menuParts.item}
        {...menuItemTextAttributes(item)}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        data-agent-confirm={item["data-agent-confirm"]}
      >
        {@render itemContent(item)}
      </MenuItem>
    {/if}
  {/each}
{/snippet}

<div
  {...menuRootAttributes({ variant, motion, invoker })}
  data-ui-m3e-menu-initial-open={initiallyOpen ? "" : undefined}
  bind:this={root}
>
  <FoundationMenu
    bind:open
    {defaultOpen}
    {onAction}
    {onCheckedChange}
    {onOpenChange}
    {onValueChange}
  >
    {#if invoker === "context"}
      <MenuContextTrigger
        {...menuParts.contextTrigger}
        onkeydown={(event) => menuContextKeyDown(event, event.currentTarget)}
        tabindex={0}
      >
        {label}
      </MenuContextTrigger>
    {:else}
      <MenuTrigger {...menuParts.trigger}>{label}</MenuTrigger>
    {/if}
    <MenuContent {...menuParts.content} aria-label={label} keepMounted>
      {@render entries(items)}
    </MenuContent>
  </FoundationMenu>
</div>
