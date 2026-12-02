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
  import type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";

  export interface DialogPart {
    readonly key: string;
    readonly part: "headline" | "body" | "actions";
    readonly content: Snippet;
  }

  export interface DialogProps extends DialogOptions {
    readonly trigger: Snippet;
    readonly parts: readonly DialogPart[];
  }
</script>

<script lang="ts">
  import {
    Dialog as FoundationDialog,
    DialogBackdrop,
    DialogContent,
    DialogTrigger,
  } from "@ui-sdk/svelte/dialog";
  import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";
  import DialogHeadline from "./headline.svelte";
  import DialogBody from "./body.svelte";
  import DialogActions from "./actions.svelte";

  const id = $props.id();

  let {
    trigger,
    parts,
    open = $bindable(),
    defaultOpen,
    dismissible,
    onOpenChange,
  }: DialogProps = $props();
  const lastBody = $derived(parts.findLastIndex((part) => part.part === "body"));
  const lastHeadline = $derived(parts.findLastIndex((part) => part.part === "headline"));
  const labelId = $derived(lastHeadline === -1 ? `${id}-trigger` : `${id}-headline-${lastHeadline}`);
  const descriptionId = $derived(lastBody === -1 ? undefined : `${id}-description-${lastBody}`);
</script>

<div {...dialogParts.root}>
  <FoundationDialog bind:open {defaultOpen} {dismissible} {onOpenChange} modal closeOnOutsidePress>
    <DialogTrigger {...dialogParts.trigger}>
      {#snippet render({ props })}
        <button {...props} id={`${id}-trigger`}>{@render trigger()}</button>
      {/snippet}
    </DialogTrigger>
    <DialogBackdrop {...dialogParts.backdrop} />
    <DialogContent {...dialogParts.content} keepMounted>
      {#snippet render({ props })}
        <div {...props} aria-labelledby={labelId} aria-describedby={descriptionId}>
          {#each parts as part, index (part.key)}
            {#if part.part === "headline"}
              <DialogHeadline id={`${id}-headline-${index}`}>{@render part.content()}</DialogHeadline>
            {:else if part.part === "body"}
              <DialogBody id={`${id}-description-${index}`}>{@render part.content()}</DialogBody>
            {:else}
              <DialogActions>{@render part.content()}</DialogActions>
            {/if}
          {/each}
        </div>
      {/snippet}
    </DialogContent>
  </FoundationDialog>
</div>
