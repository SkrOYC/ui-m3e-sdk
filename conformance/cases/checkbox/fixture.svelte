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
  import Checkbox from "./checkbox.svelte";
  import {
    checkboxGroupAttributes,
    compactSpecimens,
    densityLevels,
    densitySpecimen,
    expandedSpecimens,
    formFields,
    formId,
    formOutputId,
    groupDefinitions,
    motionSpecimens,
    stateSpecimens,
  } from "./shared.js";
</script>

<section data-checkbox-section="states" aria-label="Checkbox states">
  <h2>Checkbox states</h2>
  <div data-checkbox-grid>
    {#each stateSpecimens as specimen (specimen.id)}
      <Checkbox {specimen} />
    {/each}
  </div>
</section>
<section data-checkbox-section="motion" aria-label="Checkbox motion">
  <h2>Checkbox motion</h2>
  <div data-checkbox-grid>
    {#each motionSpecimens as specimen (specimen.id)}
      <Checkbox {specimen} />
    {/each}
  </div>
</section>
<section data-checkbox-section="groups" aria-label="Checkbox groups">
  <h2>Checkbox groups</h2>
  {#each groupDefinitions as group (group.id)}
    <fieldset {...checkboxGroupAttributes(group.id)}>
      <legend>{group.legend}</legend>
      <Checkbox specimen={group.parent} groupRole="parent" />
      <div data-checkbox-children>
        {#each group.children as specimen (specimen.id)}
          <Checkbox {specimen} groupRole="child" />
        {/each}
      </div>
    </fieldset>
  {/each}
</section>
<section data-checkbox-section="form" aria-label="Checkbox form">
  <h2>Checkbox form</h2>
  <form id={formId} data-checkbox-form="">
    {#each formFields as specimen (specimen.id)}
      <Checkbox {specimen} />
    {/each}
    <div data-checkbox-actions>
      <button type="submit">Submit choices</button>
      <button type="reset">Reset choices</button>
    </div>
  </form>
  <output id={formOutputId} data-checkbox-result=""></output>
</section>
<section data-checkbox-section="adaptive" aria-label="Adaptive checkbox arrangements">
  <h2>Adaptive checkbox arrangements</h2>
  <div data-checkbox-adaptive>
    <div data-checkbox-pane="compact">
      <h3>Compact window</h3>
      <div data-checkbox-list>
        {#each compactSpecimens as specimen (specimen.id)}
          <Checkbox {specimen} />
        {/each}
      </div>
    </div>
    <div data-checkbox-pane="expanded">
      <h3>Expanded window</h3>
      <div data-checkbox-list>
        {#each expandedSpecimens as specimen (specimen.id)}
          <Checkbox {specimen} />
        {/each}
      </div>
    </div>
    <div>
      <h3>Density levels</h3>
      <div data-checkbox-density>
        {#each densityLevels as level (level)}
          <div data-ui-m3e-density={level}>
            <Checkbox specimen={densitySpecimen(level)} />
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>
