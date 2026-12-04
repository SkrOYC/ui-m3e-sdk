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
  import type { Snippet } from "svelte";
  import { DialogClose } from "@ui-sdk/svelte/dialog";

  import { dialogParts } from "@ui-m3e-sdk/core/descriptions/dialog";

  interface Props {
    readonly children: Snippet;
    readonly value?: string;
    readonly "aria-label"?: string;
    readonly "data-agent-confirm"?: string;
  }

  let { children, value, "aria-label": label, "data-agent-confirm": confirmation }: Props = $props();
</script>

<DialogClose {...dialogParts.action} {value} aria-label={label} data-agent-confirm={confirmation}>
  {@render children()}
</DialogClose>
