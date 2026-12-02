<script lang="ts" module>
  import type { ButtonOptions } from "@ui-m3e-sdk/core/descriptions/button";
  import type { Snippet } from "svelte";

  import type { ControlProps } from "./control-props.js";

  export interface ButtonProps extends ButtonOptions, ControlProps {
    readonly children: Snippet;
    readonly leadingIcon?: Snippet;
    readonly trailingIcon?: Snippet;
  }
</script>

<script lang="ts">
  import { componentPartAttributes } from "@ui-m3e-sdk/core/descriptions/adapter";
  import {
    buttonDescription,
    buttonUsesToggle,
    reportTextToggle,
  } from "@ui-m3e-sdk/core/descriptions/button";

  import Control from "./control.svelte";

  let { children, leadingIcon, trailingIcon, variant, size, shape, toggle, pressed = $bindable(), pressed: ownerPressed, ...attributes }: ButtonProps = $props();
  const usesToggle = $derived(buttonUsesToggle({ toggle, variant }));
  const root = $derived(componentPartAttributes(buttonDescription, "root", { shape, size, toggle: usesToggle, variant }));
  const surface = componentPartAttributes(buttonDescription, "surface");
  const label = componentPartAttributes(buttonDescription, "label");
  const leading = componentPartAttributes(buttonDescription, "leading-icon");
  const trailing = componentPartAttributes(buttonDescription, "trailing-icon");

  $effect(() => {
    reportTextToggle({ toggle, variant });
  });
</script>

<Control {...attributes} {...root} bind:pressed={() => ownerPressed, (value) => { pressed = value; }} toggle={usesToggle}>
  <span {...surface}>
    {#if leadingIcon}
      <span {...leading} aria-hidden="true">{@render leadingIcon()}</span>
    {/if}
    <span {...label}>{@render children()}</span>
    {#if trailingIcon}
      <span {...trailing} aria-hidden="true">{@render trailingIcon()}</span>
    {/if}
  </span>
</Control>
