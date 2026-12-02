"use client";

import { componentPartAttributes } from "@ui-m3e-sdk/core/descriptions/adapter";
import {
  iconButtonDescription,
  reportUnnamedIconButton,
} from "@ui-m3e-sdk/core/descriptions/icon-button";
import type { IconButtonOptions } from "@ui-m3e-sdk/core/descriptions/icon-button";
import type { ReactNode } from "react";

import { Control } from "../button/control.js";
import type { ControlProps } from "../button/control.js";

export interface IconButtonProps extends IconButtonOptions, ControlProps {
  readonly icon: ReactNode;
}

const surface = componentPartAttributes(iconButtonDescription, "surface");
const iconPart = componentPartAttributes(iconButtonDescription, "icon");

export const IconButton = ({
  icon,
  shape,
  size,
  toggle,
  variant,
  width,
  ...attributes
}: IconButtonProps): React.JSX.Element => {
  const root = componentPartAttributes(iconButtonDescription, "root", {
    shape,
    size,
    toggle,
    variant,
    width,
  });

  return (
    <Control
      {...attributes}
      {...root}
      checkName={reportUnnamedIconButton}
      toggle={toggle === true}
    >
      <span {...surface}>
        <span {...iconPart} aria-hidden="true">
          {icon}
        </span>
      </span>
    </Control>
  );
};
