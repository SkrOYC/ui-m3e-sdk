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

<script lang="ts" module>
  import type { Switch as SwitchComponent, SwitchController } from "@ui-sdk/svelte/switch";
  import type { ComponentProps, Snippet } from "svelte";

  import type { SwitchOptions } from "@ui-m3e-sdk/core/descriptions/switch";

  export interface SwitchProps
    extends SwitchOptions, Omit<ComponentProps<typeof SwitchComponent>, "children" | "controller" | "onkeydown" | "render"> {
    readonly controller?: SwitchController;
    readonly onkeydown?: ((event: KeyboardEvent & { currentTarget: HTMLButtonElement }) => void) | null | undefined;
    readonly selectedIcon?: Snippet;
    readonly unselectedIcon?: Snippet;
  }
</script>

<script lang="ts">
  import { createSwitchController, Switch as FoundationSwitch, SwitchThumb } from "@ui-sdk/svelte/switch";

  import { attachSwitchInteractions, handleSwitchEnter, switchParts } from "@ui-m3e-sdk/core/descriptions/switch";

  let { checked = $bindable(), checked: ownerChecked, controller, icons, onkeydown, selectedIcon, unselectedIcon, ...attributes }: SwitchProps = $props();

  const defaultController = createSwitchController();
  const activeController = $derived(controller ?? defaultController);

  const attach = (control: HTMLButtonElement): (() => void) => {
    const initiallyChecked = control.getAttribute("aria-checked") === "true";
    // Svelte clears the form input's checked attribute while hydrating.
    queueMicrotask(() => {
      const input = control.nextElementSibling;
      if (input instanceof HTMLInputElement && input.dataset.slot === "switch-input") {
        input.defaultChecked = initiallyChecked;
      }
    });
    return attachSwitchInteractions(control, {
      getChecked: () => activeController.getChecked(),
      setChecked: (value, details) => activeController.setChecked(value, details),
      toggle: (details) => activeController.toggle(details),
    }, { enter: false });
  };
</script>

<FoundationSwitch {...attributes} {...switchParts.root({ icons })} controller={activeController} onkeydown={(event) => { onkeydown?.(event); handleSwitchEnter(event.currentTarget, event, activeController, event); }} bind:checked={() => typeof ownerChecked === "boolean" ? ownerChecked : undefined, (value) => { checked = value; }}>
  {#snippet render({ props })}
    <button {...props} {@attach attach}>
      <span {...switchParts.track} aria-hidden="true">
        <SwitchThumb {...switchParts.thumb}>
          {#if selectedIcon && (icons === "selected" || icons === "both")}
            <span {...switchParts.selectedIcon}>{@render selectedIcon()}</span>
          {/if}
          {#if unselectedIcon && (icons === "unselected" || icons === "both")}
            <span {...switchParts.unselectedIcon}>{@render unselectedIcon()}</span>
          {/if}
        </SwitchThumb>
      </span>
    </button>
  {/snippet}
</FoundationSwitch>
