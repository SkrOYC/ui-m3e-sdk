"use client";

import { attachButtonPress } from "@ui-m3e-sdk/core/descriptions/button";
import { sourceOf } from "@ui-sdk/core";
import { Button as FoundationButton } from "@ui-sdk/react/button";
import { Toggle as FoundationToggle } from "@ui-sdk/react/toggle";
import type { ComponentProps, ReactNode } from "react";
import { useCallback } from "react";

export interface ControlProps extends Omit<
  ComponentProps<"button">,
  "children" | "onClick"
> {
  readonly onClick?: ComponentProps<typeof FoundationButton>["onClick"];
  readonly focusableWhenDisabled?: boolean;
  readonly pressed?: boolean;
  readonly defaultPressed?: boolean;
  readonly onPressedChange?: ComponentProps<
    typeof FoundationToggle
  >["onPressedChange"];
}

interface Props extends ControlProps {
  readonly children: ReactNode;
  readonly toggle: boolean;
  readonly checkName?: (control: HTMLButtonElement) => void;
}

export const Control = ({
  checkName,
  children,
  defaultPressed,
  disabled,
  focusableWhenDisabled,
  onClick,
  onPressedChange,
  pressed,
  ref,
  toggle,
  type,
  value,
  ...attributes
}: Props): React.JSX.Element => {
  const attach = useCallback(
    (control: HTMLButtonElement | null) => {
      let detach: (() => void) | undefined;
      if (control !== null) {
        checkName?.(control);
        const unbind = attachButtonPress(control);
        const cleanup = typeof ref === "function" ? ref(control) : undefined;
        if (ref !== undefined && ref !== null && typeof ref === "object") {
          ref.current = control;
        }
        detach = () => {
          unbind();
          if (typeof cleanup === "function") {
            cleanup();
          } else if (typeof ref === "function") {
            ref(null);
          } else if (ref !== undefined && ref !== null) {
            ref.current = null;
          }
        };
      }
      return detach;
    },
    [checkName, ref]
  );

  const render = (props: ComponentProps<"button">): React.JSX.Element => (
    <button
      type="button"
      {...props}
      aria-disabled={
        props.disabled === true ? undefined : props["aria-disabled"]
      }
      value={value}
    >
      {children}
    </button>
  );

  if (toggle) {
    return (
      <FoundationToggle
        {...attributes}
        defaultPressed={defaultPressed}
        disabled={disabled}
        focusableWhenDisabled={focusableWhenDisabled}
        onClick={
          onClick === undefined
            ? undefined
            : (event) => {
                if (
                  !event.currentTarget.matches(
                    ':disabled, [aria-disabled="true"]'
                  )
                ) {
                  onClick(event, { source: sourceOf(event.nativeEvent) });
                }
              }
        }
        onPressedChange={onPressedChange}
        pressed={pressed}
        render={render}
        ref={attach}
        value={typeof value === "string" ? value : undefined}
      />
    );
  }

  return (
    <FoundationButton
      {...attributes}
      disabled={disabled}
      focusableWhenDisabled={focusableWhenDisabled}
      onClick={onClick}
      render={render}
      ref={attach}
      type={
        disabled === true && focusableWhenDisabled === true ? "button" : type
      }
    />
  );
};
