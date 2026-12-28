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
  import ButtonGroup from "./button-group.svelte";
  import { fixtureSections } from "./shared.js";
</script>

{#each fixtureSections as section (section.id)}
  <section
    data-button-group-layout={section.layout}
    data-button-group-section={section.id}
    aria-label={section.title}
  >
    <h2>{section.title}</h2>
    {#each section.specimens as specimen (specimen.id)}
      <div data-group-pane={specimen.pane} data-group-sample={specimen.id}>
        <ButtonGroup group={specimen} />
      </div>
    {/each}
  </section>
{/each}
<output id="button-group-result" data-count="0"></output>
