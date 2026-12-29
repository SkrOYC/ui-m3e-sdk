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
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements";

  import type { CardBehaviorOptions } from "@ui-m3e-sdk/core/behaviors/card";

  export interface CardProps extends CardBehaviorOptions, HTMLAttributes<HTMLElement>,
    Pick<HTMLAnchorAttributes, "download" | "hreflang" | "media" | "ping" | "referrerpolicy" | "rel" | "target"> {
    readonly children: Snippet;
  }
</script>

<script lang="ts">
  import { createParts } from "@ui-sdk/svelte/primitive";

  import { cardBehavior } from "@ui-m3e-sdk/core/behaviors/card";
  import { readComponentOptions } from "@ui-m3e-sdk/core/descriptions/adapter";
  import { cardDescription } from "@ui-m3e-sdk/core/descriptions/card";

  const { Root: CardRoot } = createParts(cardBehavior, { root: "div" });
  let { children, clickable: suppliedClickable, variant: suppliedVariant, disabled, href, id, ...attributes }: CardProps = $props();
  const { clickable, variant } = $derived(readComponentOptions(cardDescription, { clickable: suppliedClickable, variant: suppliedVariant }));
</script>

<CardRoot {...attributes} {clickable} {variant} disabled={disabled === true || (href !== undefined && (attributes["aria-disabled"] === true || attributes["aria-disabled"] === "true"))} {href} id={id ?? undefined}>
  {#snippet render({ props })}
    {#if href !== undefined}
      <a {...props}>{@render children()}</a>
    {:else if clickable === true}
      <button {...props} type="button">{@render children()}</button>
    {:else}
      <div {...props}>{@render children()}</div>
    {/if}
  {/snippet}
</CardRoot>
