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
  import Fab from "./fab.svelte";
  import {
    adaptiveSpecimens,
    colorSpecimens,
    extendedSpecimens,
    sizeSpecimens,
  } from "./shared.js";
</script>

<section data-fab-section="sizes" aria-label="FAB sizes">
  <h2>FAB sizes</h2>
  {#each sizeSpecimens as specimen (specimen.label)}
    <Fab {...specimen} />
  {/each}
</section>
<section data-fab-section="colors" aria-label="FAB color styles">
  <h2>FAB color styles</h2>
  {#each colorSpecimens as specimen (specimen.label)}
    <Fab {...specimen} />
  {/each}
</section>
<section data-fab-section="extended" aria-label="Extended FABs">
  <h2>Extended FABs</h2>
  {#each extendedSpecimens as specimen (specimen.label)}
    <Fab {...specimen} />
  {/each}
</section>
<section data-fab-section="adaptive" aria-label="Adaptive FAB placement">
  <h2>Adaptive FAB placement</h2>
  <div data-fab-pane="compact">
    <span>Compact window</span>
    <Fab {...adaptiveSpecimens.compact} />
  </div>
  <div data-fab-pane="expanded">
    <span>Expanded window</span>
    <Fab {...adaptiveSpecimens.expanded} />
  </div>
</section>
<output id="fab-result" data-count="0"></output>
