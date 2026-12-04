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
  import type { DialogOptions } from "@ui-m3e-sdk/core/descriptions/dialog";

  export interface DialogPart {
    readonly key: string;
    readonly part: "headline" | "body" | "hero-icon" | "scroll-body" | "actions" | "stacked-actions";
    readonly content: Snippet;
  }

  export interface DialogHeaderPart {
    readonly key: string;
    readonly part: "header";
    readonly content: Snippet;
    readonly start: Snippet;
    readonly end: Snippet;
  }

  export interface DialogDividerPart {
    readonly key: string;
    readonly part: "divider";
  }

  export interface DialogProps extends DialogOptions {
    readonly trigger: Snippet;
    readonly parts: readonly (DialogPart | DialogHeaderPart | DialogDividerPart)[];
  }
</script>

<script lang="ts">
  import { AlertDialog as FoundationAlertDialog } from "@ui-sdk/svelte/alert-dialog";
  import { onMount, untrack } from "svelte";
  import {
    Dialog as FoundationDialog,
    DialogBackdrop,
    DialogContent,
    DialogTrigger,
  } from "@ui-sdk/svelte/dialog";
  import { dialogParts, dialogRole, dialogRootAttributes } from "@ui-m3e-sdk/core/descriptions/dialog";
  import DialogHeadline from "./headline.svelte";
  import DialogBody from "./body.svelte";
  import DialogActions from "./actions.svelte";

  const id = $props.id();

  let {
    trigger,
    parts,
    form,
    triggerLabel,
    open = $bindable(),
    defaultOpen,
    dismissible,
    onOpenChange,
  }: DialogProps = $props();
  let initiallyOpen = $state(untrack(() => open ?? defaultOpen ?? false));
  let root: HTMLDivElement;
  onMount(() => {
    if (!initiallyOpen) {
      return;
    }
    if (root.querySelector(':scope > [data-ui-m3e="dialog-content"][data-closed]') !== null) {
      initiallyOpen = false;
      return;
    }
    const observer = new MutationObserver((records) => {
      if (records.some(({ target, oldValue }) => target instanceof HTMLElement && target.parentElement === root && target.dataset.uiM3e === "dialog-content" && (oldValue !== null || Object.hasOwn(target.dataset, "closed")))) {
        initiallyOpen = false;
        observer.disconnect();
      }
    });
    observer.observe(root, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-closed"] });
    return () => observer.disconnect();
  });
  const lastBody = $derived(parts.findLastIndex((part) => part.part === "body"));
  const lastScrollBody = $derived(parts.findLastIndex((part) => part.part === "scroll-body"));
  const descriptionIndex = $derived(lastBody === -1 && form === "alert" ? lastScrollBody : lastBody);
  const lastHeadline = $derived(parts.findLastIndex((part) => part.part === "headline" || part.part === "header"));
  const labelId = $derived(lastHeadline === -1 ? `${id}-trigger` : `${id}-headline-${lastHeadline}`);
  const descriptionId = $derived(descriptionIndex === -1 ? undefined : `${id}-description-${descriptionIndex}`);
</script>

{#snippet content()}
    <DialogTrigger {...dialogParts.trigger}>
      {#snippet render({ props })}
        <button {...props} id={`${id}-trigger`} aria-label={triggerLabel}>{@render trigger()}</button>
      {/snippet}
    </DialogTrigger>
    <DialogBackdrop {...dialogParts.backdrop} />
    <DialogContent {...dialogParts.content} keepMounted>
      {#snippet render({ props })}
        <div {...props} role={dialogRole(form)} aria-labelledby={labelId} aria-describedby={descriptionId}>
          {#each parts as part, index (part.key)}
            {#if part.part === "header"}
              <header {...dialogParts.header}>
                {@render part.start()}
                <DialogHeadline id={`${id}-headline-${index}`}>{@render part.content()}</DialogHeadline>
                {@render part.end()}
              </header>
            {:else if part.part === "headline"}
              <DialogHeadline id={`${id}-headline-${index}`}>{@render part.content()}</DialogHeadline>
            {:else if part.part === "body"}
              <DialogBody id={`${id}-description-${index}`}>{@render part.content()}</DialogBody>
            {:else if part.part === "hero-icon"}
              <span {...dialogParts.heroIcon} aria-hidden="true">{@render part.content()}</span>
            {:else if part.part === "divider"}
              <hr {...dialogParts.divider} />
            {:else if part.part === "scroll-body"}
              <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keep overflow content reachable with the keyboard.) -->
              <section {...dialogParts.scrollBody} aria-labelledby={labelId} tabindex="0">{#if index === descriptionIndex}<div id={descriptionId}>{@render part.content()}</div>{:else}{@render part.content()}{/if}</section>
            {:else}
              <DialogActions stacked={part.part === "stacked-actions"}>{@render part.content()}</DialogActions>
            {/if}
          {/each}
        </div>
      {/snippet}
    </DialogContent>
{/snippet}

<div {...dialogRootAttributes(form)} bind:this={root} data-ui-m3e-dialog-initial-open={initiallyOpen ? "" : undefined}>
  {#if form === "alert"}
    <FoundationAlertDialog bind:open {defaultOpen} {dismissible} {onOpenChange}>{@render content()}</FoundationAlertDialog>
  {:else}
    <FoundationDialog bind:open {defaultOpen} {dismissible} {onOpenChange} modal closeOnOutsidePress>{@render content()}</FoundationDialog>
  {/if}
</div>
