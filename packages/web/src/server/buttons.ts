import {
  componentPartAttributes,
  readComponentOption,
} from "@ui-m3e-sdk/core/descriptions/adapter";
import {
  buttonDescription,
  buttonUsesToggle,
} from "@ui-m3e-sdk/core/descriptions/button";
import type { ButtonOptions } from "@ui-m3e-sdk/core/descriptions/button";
import { iconButtonDescription } from "@ui-m3e-sdk/core/descriptions/icon-button";
import type { IconButtonOptions } from "@ui-m3e-sdk/core/descriptions/icon-button";
import { uiM3eAttributePrefix } from "@ui-m3e-sdk/core/diagnostics";
import { button } from "@ui-sdk/core/button";
import { toggle } from "@ui-sdk/core/toggle";

import { preparedAttribute } from "../button/prepared.js";
import { foundationPartAttributes } from "./foundation.js";
import { renderMarkup } from "./markup.js";
import type { MarkupElement, MarkupNode } from "./markup.js";

interface ControlOptions {
  readonly attributes?: Readonly<Record<string, string | undefined>>;
  readonly disabled?: boolean;
  readonly focusableWhenDisabled?: boolean;
  readonly type?: "button" | "reset" | "submit";
  readonly pressed?: boolean;
  readonly defaultPressed?: boolean;
}

export interface ButtonProps extends ButtonOptions, ControlOptions {
  readonly label: readonly MarkupNode[];
  readonly leadingIcon?: readonly MarkupNode[];
  readonly trailingIcon?: readonly MarkupNode[];
}

export interface IconButtonProps extends IconButtonOptions, ControlOptions {
  readonly icon: readonly MarkupNode[];
}

interface FoundationControl {
  readonly part: (
    slot: "root"
  ) => Parameters<typeof foundationPartAttributes>[0];
  readonly destroy: () => void;
}

const controlMarkup = (
  options: ControlOptions,
  usesToggle: boolean,
  part: Readonly<Record<string, string | undefined>>,
  surface: MarkupElement
): MarkupElement => {
  const {
    attributes,
    disabled,
    focusableWhenDisabled,
    pressed,
    defaultPressed,
    type,
  } = options;
  const normalizedAttributes = Object.fromEntries(
    Object.entries(attributes ?? {}).map(([name, value]) => [
      name.toLowerCase(),
      value,
    ])
  );
  const primitiveOptions = {
    disabled,
    focusableWhenDisabled,
    id: normalizedAttributes.id ?? "ui-m3e-control",
  };
  const instance: FoundationControl = usesToggle
    ? toggle({
        ...primitiveOptions,
        defaultPressed: pressed === undefined ? defaultPressed : undefined,
        pressed,
      })
    : button({
        ...primitiveOptions,
        type:
          disabled === true && focusableWhenDisabled === true ? "button" : type,
      });
  const foundationAttributes = (() => {
    try {
      return foundationPartAttributes(instance.part("root"));
    } finally {
      instance.destroy();
    }
  })();
  const controlAttributes: Readonly<Record<string, string | undefined>> = {
    ...normalizedAttributes,
    ...Object.fromEntries(
      Object.entries(foundationAttributes).filter(
        ([, value]) => value !== undefined
      )
    ),
    ...part,
    disabled:
      disabled === true && focusableWhenDisabled === true
        ? undefined
        : foundationAttributes.disabled,
  };

  return {
    tag: usesToggle ? "ui-toggle" : "ui-button",
    attributes: {
      [uiM3eAttributePrefix]: "button-foundation-wrapper",
      "data-ui-m3e-wrapper": "",
      "default-pressed":
        usesToggle && (pressed ?? defaultPressed) === true ? "" : undefined,
      disabled: disabled === true ? "" : undefined,
      "focusable-when-disabled":
        focusableWhenDisabled === true ? "" : undefined,
    },
    children: [
      {
        tag: "button",
        attributes: {
          ...controlAttributes,
          "aria-disabled":
            controlAttributes.disabled === undefined
              ? controlAttributes["aria-disabled"]
              : undefined,
        },
        children: [surface],
      },
    ],
  };
};

const renderIcon = (
  attributes: MarkupElement["attributes"],
  children: readonly MarkupNode[]
): MarkupElement => ({
  tag: "span",
  attributes: { ...attributes, "aria-hidden": "true" },
  children,
});

export const buttonMarkup = (props: ButtonProps): MarkupElement => {
  const variant = readComponentOption(
    buttonDescription,
    "variant",
    props.variant
  );
  const usesToggle = buttonUsesToggle(props);
  const root = componentPartAttributes(buttonDescription, "root", {
    ...props,
    toggle: usesToggle,
    variant,
  });
  const label: MarkupElement = {
    tag: "span",
    attributes: componentPartAttributes(buttonDescription, "label"),
    children: props.label,
  };
  const children = [label];
  if (props.leadingIcon !== undefined) {
    children.unshift(
      renderIcon(
        componentPartAttributes(buttonDescription, "leading-icon"),
        props.leadingIcon
      )
    );
  }
  if (props.trailingIcon !== undefined) {
    children.push(
      renderIcon(
        componentPartAttributes(buttonDescription, "trailing-icon"),
        props.trailingIcon
      )
    );
  }

  return {
    tag: "ui-m3e-button",
    attributes: {
      [uiM3eAttributePrefix]: "button-wrapper",
      [preparedAttribute]: "",
      "data-ui-m3e-wrapper": "",
      disabled: props.disabled === true ? "" : undefined,
      "focusable-when-disabled":
        props.focusableWhenDisabled === true ? "" : undefined,
      pressed:
        usesToggle && props.pressed !== undefined
          ? String(props.pressed)
          : undefined,
      toggle: props.toggle === true ? "" : undefined,
      variant,
      type:
        props.disabled === true && props.focusableWhenDisabled === true
          ? props.type
          : undefined,
    },
    children: [
      controlMarkup(props, usesToggle, root, {
        tag: "span",
        attributes: componentPartAttributes(buttonDescription, "surface"),
        children,
      }),
    ],
  };
};

export const iconButtonMarkup = (props: IconButtonProps): MarkupElement => ({
  tag: "ui-m3e-icon-button",
  attributes: {
    [uiM3eAttributePrefix]: "icon-button-wrapper",
    [preparedAttribute]: "",
    "data-ui-m3e-wrapper": "",
    disabled: props.disabled === true ? "" : undefined,
    "focusable-when-disabled":
      props.focusableWhenDisabled === true ? "" : undefined,
    pressed:
      props.toggle === true && props.pressed !== undefined
        ? String(props.pressed)
        : undefined,
    type:
      props.disabled === true && props.focusableWhenDisabled === true
        ? props.type
        : undefined,
  },
  children: [
    controlMarkup(
      props,
      props.toggle === true,
      componentPartAttributes(iconButtonDescription, "root", props),
      {
        tag: "span",
        attributes: componentPartAttributes(iconButtonDescription, "surface"),
        children: [
          renderIcon(
            componentPartAttributes(iconButtonDescription, "icon"),
            props.icon
          ),
        ],
      }
    ),
  ],
});

export const renderButton = (props: ButtonProps): string =>
  renderMarkup(buttonMarkup(props));
export const renderIconButton = (props: IconButtonProps): string =>
  renderMarkup(iconButtonMarkup(props));
