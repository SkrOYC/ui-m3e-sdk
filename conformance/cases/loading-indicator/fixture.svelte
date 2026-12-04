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
  import { LoadingIndicator } from "../../../packages/svelte/src/loading-indicator/index.js";

  import { examples, placements, sizeLabel, sizes } from "./shared.js";

  interface Props {
    readonly compositions?: boolean;
    readonly connect?: (setValue: (value: number | null) => void) => void;
  }

  let { compositions = false, connect }: Props = $props();
  let value: number | null | undefined = $state(undefined);

  $effect(() => {
    connect?.((next) => {
      value = next;
    });
  });
</script>

{#if compositions}
  <div data-loading-sizes="">
    {#each sizes as size (size)}
      <div data-loading-size={size}>
        <LoadingIndicator label={sizeLabel(size, false)} />
        <LoadingIndicator contained label={sizeLabel(size, true)} />
      </div>
    {/each}
  </div>
  <div data-loading-placement="action">
    <button
      type="button"
      aria-label="Scan device"
      aria-busy="true"
      disabled
    ></button>
    <LoadingIndicator {...placements.action} />
  </div>
  <div data-loading-placement="tab">
    <a href="#library" aria-current="page">Library</a>
    <LoadingIndicator {...placements.tab} />
  </div>
  <div data-loading-placement="empty">
    <LoadingIndicator {...placements.empty} />
  </div>
  <div data-loading-placement="overlay">
    <article id="library" aria-busy="true">Recent articles</article>
    <LoadingIndicator {...placements.overlay} />
  </div>
{:else}
  {#each examples as example (example.label)}
    <LoadingIndicator
      {...example}
      value={example.value === undefined || value === undefined ? example.value : value}
    />
  {/each}
{/if}
