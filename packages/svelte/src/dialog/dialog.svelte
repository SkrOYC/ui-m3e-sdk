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

  export interface DialogProps extends DialogOptions {
    readonly trigger: Snippet;
    readonly children: Snippet;
  }
</script>

<script lang="ts">
  import {
    Dialog as FoundationDialog,
    DialogBackdrop,
    DialogContent,
    DialogTrigger,
  } from "@ui-sdk/svelte/dialog";
  import { setContext } from "svelte";

  import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";
  import { dialogBodyContext } from "./context.js";

  const id = $props.id();
  const descriptionId = `${id}-description`;
  setContext(dialogBodyContext, descriptionId);

  let {
    trigger,
    children,
    open = $bindable(),
    defaultOpen,
    dismissible,
    onOpenChange,
  }: DialogProps = $props();
</script>

<div {...dialogParts.root}>
  <FoundationDialog bind:open {defaultOpen} {dismissible} {onOpenChange} modal closeOnOutsidePress>
    <DialogTrigger {...dialogParts.trigger}>{@render trigger()}</DialogTrigger>
    <DialogBackdrop {...dialogParts.backdrop} />
    <DialogContent {...dialogParts.content} keepMounted>
      {#snippet render({ props })}
        <div {...props} aria-describedby={descriptionId}>
          {@render children()}
        </div>
      {/snippet}
    </DialogContent>
  </FoundationDialog>
</div>
