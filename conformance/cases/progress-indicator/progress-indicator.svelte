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
  import { progressButton } from "./pinned.js";
  import { progressModel } from "./shared.js";
  import type { ProgressSpecimen } from "./shared.js";

  let { specimen }: { specimen: ProgressSpecimen } = $props();
  const model = $derived(progressModel(specimen));
</script>

{#snippet indicator(current: typeof model)}
  <div {...current.rootAttributes}>
    <svg aria-hidden="true" focusable="false" viewBox={current.viewBox}>
      {#if current.geometry.kind === "circular" && current.rotations}
        <g data-progress-rotation="global">
          <g data-progress-rotation="extra">
            {#each current.track as part (part.piece)}
              <path
                aria-hidden="true"
                data-progress-piece={part.piece}
                data-ui-m3e="progress-track"
                d={part.d}
              ></path>
            {/each}
            {#each current.active as part (part.piece)}
              <path
                aria-hidden="true"
                data-progress-piece={part.piece}
                data-ui-m3e="progress-active"
                d={part.d}
              >
                {#if part.values !== undefined}
                  <animate
                    attributeName="d"
                    calcMode="linear"
                    dur="1s"
                    repeatCount="indefinite"
                    values={part.values.join(";")}
                  ></animate>
                {/if}
              </path>
            {/each}
          </g>
        </g>
      {:else}
        {#each current.track as part (part.piece)}
          <path
            aria-hidden="true"
            data-progress-piece={part.piece}
            data-ui-m3e="progress-track"
            d={part.d}
          ></path>
        {/each}
        {#each current.active as part (part.piece)}
          <path
            aria-hidden="true"
            data-progress-piece={part.piece}
            data-ui-m3e="progress-active"
            d={part.d}
          >
            {#if part.values !== undefined}
              <animate
                attributeName="d"
                calcMode="linear"
                dur="1s"
                repeatCount="indefinite"
                values={part.values.join(";")}
              ></animate>
            {/if}
          </path>
        {/each}
      {/if}
      {#if current.stop !== undefined}
        <circle
          aria-hidden="true"
          cx={String(current.stop.cx)}
          cy={String(current.stop.cy)}
          data-ui-m3e="progress-stop"
          r={String(current.stop.r)}
        ></circle>
      {/if}
    </svg>
  </div>
{/snippet}

{#if model.button === undefined}
  {@render indicator(model)}
{:else}
  <button {...model.button.attributes}>
    <span aria-hidden="true" data-progress-button-icon="">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d={progressButton.iconPath}></path>
      </svg>
    </span>
    <span data-progress-button-label="">{model.button.label}</span>
    {@render indicator(model)}
  </button>
{/if}
