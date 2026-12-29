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
  import { onMount, untrack } from "svelte";
  import { Menu } from "../../../packages/svelte/src/menu/index.js";
  import { iconAttributes, iconPath, menuLabel } from "./shared.js";
  import type { FixtureOptions } from "./shared.js";

  let { controlled, ...options }: FixtureOptions = $props();
  let open = $state(untrack(() => options.open ?? false));
  const update = (event: Event) => {
    if (event instanceof CustomEvent && typeof event.detail === "boolean") {
      open = event.detail;
    }
  };
  onMount(() => {
    if (!controlled) {
      return;
    }
    window.addEventListener("menu-fixture-controlled-open", update);
    return () =>
      window.removeEventListener("menu-fixture-controlled-open", update);
  });
</script>

<Menu label={menuLabel} {...options} open={controlled ? open : undefined}>
  {#snippet icon(item, position)}
    <svg {...iconAttributes}>
      <path d={iconPath(item, position)} />
    </svg>
  {/snippet}
</Menu>
