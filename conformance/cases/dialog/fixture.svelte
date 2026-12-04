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
  import {
    Dialog,
    DialogAction,
    DialogBody,
  } from "../../../packages/svelte/src/dialog/index.js";
  import { Dialog as FoundationDialog, DialogContent } from "@ui-sdk/svelte/dialog";
  import {
    alertBody, alertHeadline, alertTrigger, body, confirmation, discardActions,
    discardBody, discardHeadline, discardTrigger, editorFields, editorHeadline,
    editorTrigger, headline, joinLabel, leaveLabel, resetEditorDraft, scrollChoices, scrollHeadline,
    scrollTrigger, triggerLabel,
  } from "./shared.js";
  import type { FixtureOptions } from "./shared.js";
  import { onMount, untrack } from "svelte";

  let { omitBody, multipleBodies, omitHeadline, multipleHeadlines, directBody, example, controlled, ...options }: FixtureOptions = $props();
  let editorOpen = $state(untrack(() => options.defaultOpen ?? false));
  let controlledOpen = $state(untrack(() => options.open ?? false));
  const update = (event: Event): void => {
    if (event instanceof CustomEvent && typeof event.detail === "boolean") {
      controlledOpen = event.detail;
    }
  };
  onMount(() => {
    if (!controlled) {
      return;
    }
    window.addEventListener("dialog-fixture-controlled-open", update);
    return () => window.removeEventListener("dialog-fixture-controlled-open", update);
  });
</script>

{#snippet trigger()}{triggerLabel}{/snippet}
{#snippet headlineContent()}{headline}{/snippet}
{#snippet extraHeadlineContent()}Additional heading{/snippet}
{#snippet bodyContent()}{body}{/snippet}
{#snippet extraBodyContent()}Additional context.{/snippet}
{#snippet actionContent()}
  <DialogAction value="cancel">Cancel</DialogAction>
  <DialogAction value="share" data-agent-confirm={confirmation}>Share</DialogAction>
{/snippet}
{#snippet statusTrigger()}{alertTrigger}{/snippet}
{#snippet statusHeadline()}{alertHeadline}{/snippet}
{#snippet statusBody()}{alertBody}{/snippet}
{#snippet acknowledge()}<DialogAction value="acknowledged">OK</DialogAction>{/snippet}
{#snippet cancel()}<DialogAction value="cancel">Cancel</DialogAction>{/snippet}
{#snippet networkTrigger()}{scrollTrigger}{/snippet}
{#snippet networkHeadline()}{scrollHeadline}{/snippet}
{#snippet networkIcon()}✦{/snippet}
{#snippet networkList()}
  {#each scrollChoices as choice (choice)}
    <label class="dialog-choice"><input type="radio" name="network" value={choice} defaultChecked={choice === scrollChoices[0]} />{choice}</label>
  {/each}
{/snippet}
{#snippet networkActions()}
  <DialogAction value="join">{joinLabel}</DialogAction>
  <DialogAction value="leave">{leaveLabel}</DialogAction>
{/snippet}
{#snippet editTrigger()}{editorTrigger}{/snippet}
{#snippet editHeadline()}{editorHeadline}{/snippet}
{#snippet closeTrigger()}×{/snippet}
{#snippet closeHeadline()}{discardHeadline}{/snippet}
{#snippet closeBody()}{discardBody}{/snippet}
{#snippet closeActions()}
  {#each discardActions as { label, value } (value)}
    <DialogAction {value}>{label}</DialogAction>
  {/each}
{/snippet}
{#snippet editStart()}
  <Dialog form="alert" trigger={closeTrigger} triggerLabel={discardTrigger} onOpenChange={(open, details) => {
    if (!open && details.returnValue === "discard") {
      resetEditorDraft(document);
      editorOpen = false;
    }
  }} parts={[
    { key: "headline", part: "headline", content: closeHeadline },
    { key: "body", part: "body", content: closeBody },
    { key: "actions", part: "actions", content: closeActions },
  ]} />
{/snippet}
{#snippet editEnd()}<DialogAction value="save">Save</DialogAction>{/snippet}
{#snippet editFields()}
  <form data-dialog-draft>
    {#each editorFields as field (field)}
      <label class="dialog-field">{field}<input type="text" /></label>
    {/each}
  </form>
{/snippet}
{#if directBody}
<FoundationDialog defaultOpen>
  <DialogContent><DialogBody>Direct body</DialogBody></DialogContent>
</FoundationDialog>
{:else if example === "acknowledge"}
  <Dialog {...options} form="alert" trigger={statusTrigger} parts={[
    { key: "headline", part: "headline", content: statusHeadline },
    { key: "body", part: "body", content: statusBody },
    { key: "actions", part: "actions", content: acknowledge },
  ]} />
{:else if example === "scroll-alert"}
  <Dialog {...options} open={controlled ? controlledOpen : undefined} form="alert" trigger={statusTrigger} parts={[
    { key: "headline", part: "headline", content: statusHeadline },
    { key: "message", part: "scroll-body", content: statusBody },
    { key: "actions", part: "actions", content: cancel },
  ]} />
{:else if example === "scroll"}
  <Dialog {...options} trigger={networkTrigger} parts={[
    { key: "icon", part: "hero-icon", content: networkIcon },
    { key: "headline", part: "headline", content: networkHeadline },
    { key: "divider", part: "divider" },
    { key: "choices", part: "scroll-body", content: networkList },
    { key: "actions", part: "stacked-actions", content: networkActions },
  ]} />
{:else if example === "editor"}
  <Dialog form="adaptive" bind:open={editorOpen} onOpenChange={options.onOpenChange} trigger={editTrigger} parts={[
    { key: "header", part: "header", content: editHeadline, start: editStart, end: editEnd },
    { key: "divider", part: "divider" },
    { key: "fields", part: "scroll-body", content: editFields },
  ]} />
{:else}
<Dialog {...options} {trigger} parts={[
  ...(omitHeadline ? [] : [{ key: "headline", part: "headline" as const, content: headlineContent }]),
  ...(multipleHeadlines ? [{ key: "extra-headline", part: "headline" as const, content: extraHeadlineContent }] : []),
  ...(omitBody ? [] : [{ key: "body", part: "body" as const, content: bodyContent }]),
  ...(multipleBodies ? [{ key: "extra-body", part: "body" as const, content: extraBodyContent }] : []),
  { key: "actions", part: "actions", content: actionContent },
]} />
{/if}
