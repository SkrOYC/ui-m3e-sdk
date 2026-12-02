"use client";

import { componentPartAttributes } from "@ui-m3e-sdk/core/descriptions/adapter";
import {
  buttonDescription,
  buttonUsesToggle,
  reportTextToggle,
} from "@ui-m3e-sdk/core/descriptions/button";
import type { ButtonOptions } from "@ui-m3e-sdk/core/descriptions/button";
import type { ReactNode } from "react";
import { useEffect } from "react";

import { Control } from "./control.js";
import type { ControlProps } from "./control.js";

export interface ButtonProps extends ButtonOptions, ControlProps {
  readonly children: ReactNode;
  readonly leadingIcon?: ReactNode;
  readonly trailingIcon?: ReactNode;
}

const surface = componentPartAttributes(buttonDescription, "surface");
const label = componentPartAttributes(buttonDescription, "label");
const leading = componentPartAttributes(buttonDescription, "leading-icon");
const trailing = componentPartAttributes(buttonDescription, "trailing-icon");

export const Button = ({
  children,
  leadingIcon,
  trailingIcon,
  shape,
  size,
  toggle,
  variant,
  ...attributes
}: ButtonProps): React.JSX.Element => {
  const usesToggle = buttonUsesToggle({ toggle, variant });
  const root = componentPartAttributes(buttonDescription, "root", {
    shape,
    size,
    toggle: usesToggle,
    variant,
  });

  useEffect(() => {
    reportTextToggle({ toggle, variant });
  }, [toggle, variant]);

  return (
    <Control {...attributes} {...root} toggle={usesToggle}>
      <span {...surface}>
        {leadingIcon === null || leadingIcon === undefined ? null : (
          <span {...leading} aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <span {...label}>{children}</span>
        {trailingIcon === null || trailingIcon === undefined ? null : (
          <span {...trailing} aria-hidden="true">
            {trailingIcon}
          </span>
        )}
      </span>
    </Control>
  );
};
