import type { Button } from "@ui-sdk/svelte/button";
import type { Toggle } from "@ui-sdk/svelte/toggle";
import type { ComponentProps } from "svelte";
import type { HTMLButtonAttributes } from "svelte/elements";

export interface ControlProps extends Omit<
  HTMLButtonAttributes,
  "children" | "onclick"
> {
  readonly onclick?: ComponentProps<typeof Button>["onclick"];
  readonly focusableWhenDisabled?: boolean;
  readonly pressed?: boolean;
  readonly defaultPressed?: boolean;
  readonly onPressedChange?: ComponentProps<typeof Toggle>["onPressedChange"];
}
