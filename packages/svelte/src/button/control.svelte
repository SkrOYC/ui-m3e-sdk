<script lang="ts">
  import { attachButtonPress } from "@ui-m3e-sdk/core/descriptions/button";
  import { sourceOf } from "@ui-sdk/core";
  import { Button as FoundationButton } from "@ui-sdk/svelte/button";
  import { Toggle as FoundationToggle } from "@ui-sdk/svelte/toggle";
  import type { Snippet } from "svelte";

  import type { ControlProps } from "./control-props.js";

  interface Props extends ControlProps {
    readonly children: Snippet;
    readonly toggle: boolean;
    readonly checkName?: (control: HTMLButtonElement) => void;
  }

  let {
    checkName,
    children,
    defaultPressed,
    disabled,
    focusableWhenDisabled,
    onclick,
    onPressedChange,
    pressed = $bindable(),
    toggle,
    type,
    value,
    ...attributes
  }: Props = $props();

  // Foundation emits redundant aria-disabled before attaching a native disabled button.
  const nativeAttributes = (props: Record<string, unknown>): Record<string, unknown> =>
    props.disabled === true || props.disabled === ""
      ? { ...props, "aria-disabled": undefined }
      : props;

  const attach = (control: HTMLButtonElement): (() => void) => {
    checkName?.(control);
    return attachButtonPress(control);
  };
</script>

{#snippet root(props: Record<string, unknown>)}
  <button {...nativeAttributes(props)} type={disabled && focusableWhenDisabled || toggle ? "button" : (type ?? "button")} {value} {@attach attach}>
    {@render children()}
  </button>
{/snippet}

{#if toggle}
  <FoundationToggle
    {...attributes}
    {defaultPressed}
    disabled={disabled ?? undefined}
    {focusableWhenDisabled}
    {onPressedChange}
    bind:pressed
    value={typeof value === "string" ? value : undefined}
    onclick={onclick === undefined ? undefined : (event) => {
      if (!event.currentTarget.matches(':disabled, [aria-disabled="true"]')) {
        onclick?.(event, { source: sourceOf(event) });
      }
    }}
  >
    {#snippet render({ props })}
      {@render root(props)}
    {/snippet}
  </FoundationToggle>
{:else}
  <FoundationButton {...attributes} disabled={disabled ?? undefined} {focusableWhenDisabled} {onclick} type={disabled && focusableWhenDisabled ? "button" : (type ?? undefined)} {value}>
    {#snippet render({ props })}
      {@render root(props)}
    {/snippet}
  </FoundationButton>
{/if}
