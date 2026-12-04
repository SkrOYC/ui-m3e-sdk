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
  import { Card } from "../../../packages/svelte/src/card/index.js";
  import {
    activate,
    albumDestination,
    albumLabel,
    approvalReason,
    label,
    schemes,
    unavailableAlbumLabel,
    variants,
  } from "./shared.js";
</script>

{#each variants as variant (variant)}
  <Card {variant} data-static={variant}><span>{variant}</span></Card>
{/each}
<Card variant="elevated" clickable onActivate={activate} data-agent-confirm={approvalReason}>
  <span>{label}</span>
</Card>
<Card clickable disabled><span>Unavailable card</span></Card>
<Card href="#aria-details" aria-disabled="true" hidden>Authored unavailable</Card>
<output id="card-result" data-count="0"></output>
{#each schemes as scheme (scheme)}
  <section data-ui-m3e-scheme={scheme} aria-label={scheme}>
    {#each variants as variant (variant)}
      <Card {variant} clickable onActivate={activate} data-sample="interactive">
        <span>{variant} action</span>
      </Card>
    {/each}
    {#each variants as variant (variant)}
      <Card {variant} clickable disabled data-sample="disabled">
        <span>{variant} unavailable</span>
      </Card>
    {/each}
    {#each variants as variant (variant)}
      <Card {variant} data-ui-m3e-card-dragged="">
        <span>{variant} dragged</span>
      </Card>
    {/each}
  </section>
{/each}
<section data-composition aria-label="Albums">
  <Card href={albumDestination} onActivate={activate}>
    <span>{albumLabel}</span>
  </Card>
  <Card href={albumDestination} disabled>
    <span>{unavailableAlbumLabel}</span>
  </Card>
  <Card variant="outlined">
    <details>
      <summary>Show credits</summary>
      <p>Written and recorded by the band.</p>
    </details>
    <a href={albumDestination}>Read liner notes</a>
  </Card>
  <ol data-card-collection aria-label="Album order">
    <li data-collection-item="first" draggable="true">
      <Card variant="elevated"><span>First album</span></Card>
    </li>
    <li data-collection-item="second" draggable="true">
      <Card variant="filled"><span>Second album</span></Card>
    </li>
  </ol>
  <button type="button" data-reorder>Swap album order</button>
  <h2 id="album-notes" tabindex="-1">Album notes</h2>
</section>
