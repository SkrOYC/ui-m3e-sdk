<script lang="ts" module>
  import type { IconButtonOptions } from "@ui-m3e-sdk/core/descriptions/icon-button";
  import type { Snippet } from "svelte";

  import type { ControlProps } from "../button/control-props.js";

  export interface IconButtonProps extends IconButtonOptions, ControlProps {
    readonly icon: Snippet;
  }
</script>

<script lang="ts">
  import { componentPartAttributes } from "@ui-m3e-sdk/core/descriptions/adapter";
  import {
    iconButtonDescription,
    reportUnnamedIconButton,
  } from "@ui-m3e-sdk/core/descriptions/icon-button";

  import Control from "../button/control.svelte";

  let { icon, variant, size, shape, width, toggle, pressed = $bindable(), pressed: ownerPressed, ...attributes }: IconButtonProps = $props();
  const root = $derived(componentPartAttributes(iconButtonDescription, "root", { shape, size, toggle, variant, width }));
  const surface = componentPartAttributes(iconButtonDescription, "surface");
  const iconPart = componentPartAttributes(iconButtonDescription, "icon");
</script>

<Control {...attributes} {...root} bind:pressed={() => ownerPressed, (value) => { pressed = value; }} checkName={reportUnnamedIconButton} toggle={toggle === true}>
  <span {...surface}>
    <span {...iconPart} aria-hidden="true">{@render icon()}</span>
  </span>
</Control>
