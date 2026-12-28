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
    actionButtonAttributes,
    initialTabStop,
    listContainerAttributes,
    listIconPaths,
    listItemBaseAttributes,
    listRowAttributes,
    multiActionButtonAttributes,
    multiActionPrimaryAttributes,
    selectOptionAttributes,
  } from "./shared.js";
  import type {
    ListControlKind,
    ListIconName,
    ListItemSpec,
    ListSpecimen,
  } from "./shared.js";

  let { specimen }: { specimen: ListSpecimen } = $props();
  const tabStop = $derived(initialTabStop(specimen));
  const staticAttributes = (item: ListItemSpec): Record<string, string> => ({
    ...listItemBaseAttributes(item),
    role: "listitem",
  });
  const withoutDisabled = (
    attributes: Record<string, string | undefined>
  ): Record<string, string | undefined> => {
    const next = { ...attributes };
    delete next.disabled;
    return next;
  };
</script>

{#snippet control(kind: ListControlKind)}
  <span
    aria-hidden="true"
    data-control={kind}
    data-ui-m3e="list-selection-control"
  >
    {#if kind === "checkbox"}
      <span data-ui-m3e="list-control-box">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 18 18">
          <path
            data-ui-m3e="list-control-glyph"
            d="M3.6 9L7.2 12.6L14.4 5.4"
            pathLength="1"
          ></path>
        </svg>
      </span>
    {:else if kind === "radio"}
      <span data-ui-m3e="list-control-box">
        <span data-ui-m3e="list-control-dot"></span>
      </span>
    {:else}
      <span data-ui-m3e="list-control-track">
        <span data-ui-m3e="list-control-thumb"></span>
      </span>
    {/if}
  </span>
{/snippet}

{#snippet icon(
  name: ListIconName,
  part: "leading" | "trailing",
  directional: boolean
)}
  <span
    aria-hidden="true"
    data-list-directional={directional ? "true" : undefined}
    data-ui-m3e={part === "leading"
      ? "list-leading-icon"
      : "list-trailing-icon"}
  >
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <path d={listIconPaths[name]}></path>
    </svg>
  </span>
{/snippet}

{#snippet itemParts(item: ListItemSpec, interactive: boolean)}
  {#if item.leading !== undefined}
    <span data-ui-m3e="list-leading">
      {#if item.leading.kind === "icon"}
        {@render icon(item.leading.icon, "leading", false)}
      {:else if item.leading.kind === "avatar"}
        <span aria-hidden="true" data-ui-m3e="list-leading-avatar">
          {item.leading.text}
        </span>
      {:else if item.leading.kind === "image"}
        <span aria-hidden="true" data-ui-m3e="list-leading-image">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
            <path d={listIconPaths.image}></path>
          </svg>
        </span>
      {:else}
        {@render control(item.leading.kind)}
      {/if}
    </span>
  {/if}
  <span data-ui-m3e="list-content">
    {#if item.overline !== undefined}
      <span data-ui-m3e="list-overline">{item.overline}</span>
    {/if}
    <span data-ui-m3e="list-label">{item.label}</span>
    {#if item.supporting !== undefined}
      <span data-ui-m3e="list-supporting">{item.supporting}</span>
    {/if}
  </span>
  {#if item.trailingText !== undefined || item.trailing !== undefined}
    <span data-ui-m3e="list-trailing">
      {#if item.trailingText !== undefined}
        <span data-ui-m3e="list-trailing-text">{item.trailingText}</span>
      {/if}
      {#if item.trailing !== undefined}
        {#if item.trailing.kind === "icon"}
          {@render icon(
            item.trailing.icon,
            "trailing",
            item.trailing.directional === true
          )}
        {:else}
          {@render control(item.trailing.kind)}
        {/if}
      {/if}
    </span>
  {/if}
  {#if interactive}
    <span aria-hidden="true" data-ui-m3e="list-state-layer"></span>
  {/if}
{/snippet}

<svelte:element this={"ui-m3e-list"} {...listContainerAttributes(specimen)}>
  {#each specimen.items as item (item.id)}
    {#if specimen.kind === "static"}
      <div {...staticAttributes(item)}>
        {@render itemParts(item, false)}
      </div>
    {:else if specimen.kind === "select"}
      <button
        {...withoutDisabled(
          selectOptionAttributes(specimen, item, tabStop)
        )}
        disabled={item.disabled === true}
      >
        {@render itemParts(item, true)}
      </button>
    {:else if specimen.kind === "action"}
      <div {...listRowAttributes(item)}>
        <button
          {...withoutDisabled(
            actionButtonAttributes(specimen, item, tabStop)
          )}
          disabled={item.disabled === true}
        >
          {@render itemParts(item, true)}
        </button>
      </div>
    {:else}
      <div {...listRowAttributes(item)}>
        <div {...listItemBaseAttributes(item)}>
          <button
            {...withoutDisabled(
              multiActionPrimaryAttributes(specimen, item, tabStop)
            )}
            disabled={item.disabled === true}
          >
            {@render itemParts(item, true)}
          </button>
          <span data-ui-m3e="list-actions">
            {#each item.actions ?? [] as action (action.id)}
              <button
                {...withoutDisabled(
                  multiActionButtonAttributes(
                    specimen,
                    item,
                    action,
                    tabStop
                  )
                )}
                disabled={action.disabled === true || item.disabled === true}
              >
                {@render icon(action.icon, "trailing", false)}
              </button>
            {/each}
          </span>
        </div>
      </div>
    {/if}
    {#if item.dividerAfter === true}
      <div aria-hidden="true" data-ui-m3e="list-divider" role="presentation"
      ></div>
    {/if}
  {/each}
</svelte:element>
