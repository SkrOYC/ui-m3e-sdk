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
  import { body, confirmation, headline, triggerLabel } from "./shared.js";
  import type { FixtureOptions } from "./shared.js";

  let { omitBody, multipleBodies, omitHeadline, multipleHeadlines, directBody, ...options }: FixtureOptions = $props();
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
{#if directBody}
<FoundationDialog defaultOpen>
  <DialogContent><DialogBody>Direct body</DialogBody></DialogContent>
</FoundationDialog>
{:else}
<Dialog {...options} {trigger} parts={[
  ...(omitHeadline ? [] : [{ key: "headline", part: "headline" as const, content: headlineContent }]),
  ...(multipleHeadlines ? [{ key: "extra-headline", part: "headline" as const, content: extraHeadlineContent }] : []),
  ...(omitBody ? [] : [{ key: "body", part: "body" as const, content: bodyContent }]),
  ...(multipleBodies ? [{ key: "extra-body", part: "body" as const, content: extraBodyContent }] : []),
  { key: "actions", part: "actions", content: actionContent },
]} />
{/if}
