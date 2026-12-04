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
  import { Switch } from "../../../packages/svelte/src/switch/index.js";
  import { alertsSetting, backupSetting, densities, formId, specimens } from "./shared.js";

  let { enter = false, stacked = false }: { enter?: boolean; stacked?: boolean } = $props();
</script>

<form id={formId}>
  {#each densities as density (density)}
    <section data-ui-m3e-density={density}>
      {#each specimens as { id, label, ...specimen } (id)}
        <Switch {...specimen} aria-label={label} name={id}>
          {#snippet selectedIcon()}<span data-switch-check></span>{/snippet}
          {#snippet unselectedIcon()}×{/snippet}
        </Switch>
      {/each}
    </section>
  {/each}
  <button type="submit">Save settings</button>
  <button type="reset">Reset settings</button>
</form>
<section aria-label="Optional icons">
  <Switch aria-label="Only unselected icon" icons="both">
    {#snippet unselectedIcon()}×{/snippet}
  </Switch>
  <Switch aria-label="Only selected icon" icons="both">
    {#snippet selectedIcon()}<span data-switch-check></span>{/snippet}
  </Switch>
</section>
<output id="switch-result"></output>
{#if enter}
  <form id="switch-enter-form">
    <Switch aria-label="Enter cancellation" name="enter-choice" onkeydown={(event) => {
      if (event.key === "Enter") {
        event.currentTarget.dataset.entryChecked = event.currentTarget.getAttribute("aria-checked") ?? "";
        event.currentTarget.dataset.entryPrevented = String(event.defaultPrevented);
        if (Object.hasOwn(event.currentTarget.dataset, "cancelEnter")) event.preventDefault();
      }
    }} />
    <button type="submit">Submit Enter form</button>
    <button type="reset">Reset Enter form</button>
  </form>
{/if}
{#if stacked}
  <section data-switch-settings aria-label="Data settings">
    <div>
      <label for={backupSetting.id}>{backupSetting.label}</label>
      <div id={`${backupSetting.id}-support`}>{backupSetting.support}</div>
      <Switch id={backupSetting.id} aria-describedby={`${backupSetting.id}-support`} />
    </div>
    <div>
      <label for={alertsSetting.id}>{alertsSetting.label}</label>
      <div id={`${alertsSetting.id}-support`}>{alertsSetting.support}</div>
      <Switch disabled id={alertsSetting.id} aria-describedby={`${alertsSetting.id}-support`} icons="both">
        {#snippet selectedIcon()}<span data-switch-check></span>{/snippet}
        {#snippet unselectedIcon()}×{/snippet}
      </Switch>
    </div>
  </section>
{/if}
