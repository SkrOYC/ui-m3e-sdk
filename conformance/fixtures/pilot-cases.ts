import {
  buttonDescription,
  iconButtonDescription,
} from "@ui-m3e-sdk/core/descriptions";
import type {
  ButtonOptions,
  IconButtonOptions,
} from "@ui-m3e-sdk/core/descriptions";

import type { Framework } from "./shared.js";

export interface PilotControl {
  readonly id: string;
  readonly disabled?: boolean;
  readonly focusableWhenDisabled?: boolean;
  readonly defaultPressed?: boolean;
  readonly pressed?: boolean;
  readonly attributes?: Readonly<Record<string, string>>;
}

export interface PilotButton extends PilotControl, ButtonOptions {
  readonly family: "button";
  readonly label: string;
  readonly icons?: boolean;
  readonly bookmark?: boolean;
}

export interface PilotIcon extends PilotControl, IconButtonOptions {
  readonly family: "icon";
  readonly bookmark?: boolean;
}

export type PilotCase = PilotButton | PilotIcon;

const button = (
  id: string,
  label: string,
  props: Omit<PilotButton, "family" | "id" | "label"> = {}
): PilotButton => ({ family: "button", id, label, ...props });
const icon = (
  id: string,
  label?: string,
  props: Omit<PilotIcon, "family" | "id"> = {}
): PilotIcon => ({
  family: "icon",
  id,
  ...props,
  attributes: {
    ...props.attributes,
    ...(label === undefined ? {} : { "aria-label": label }),
  },
});

const disabledToggle = {
  attributes: { "data-changes": "0", "data-clicks": "0" },
  defaultPressed: true,
  disabled: true,
  focusableWhenDisabled: true,
  toggle: true,
} as const;
const boundToggle = {
  attributes: { "data-owner": "false" },
  pressed: false,
  toggle: true,
} as const;
const controlledToggle = { pressed: false, toggle: true } as const;

export const primaryCases: readonly PilotCase[] = [
  button("primary-action", "Compose", { attributes: { "data-count": "0" } }),
  button("primary-toggle", "Keep draft", {
    attributes: { "data-source": "" },
    toggle: true,
  }),
  icon("primary-icon", "Add draft", {
    attributes: { "data-count": "0" },
    size: "x-small",
    variant: "filled",
    width: "narrow",
  }),
  icon("primary-icon-toggle", undefined, {
    attributes: { "aria-labelledby": "icon-label" },
    toggle: true,
  }),
  button("icon-and-label", "Publish draft", { icons: true }),
  button("disabled-action", "Publishing unavailable", { disabled: true }),
  button("focusable-disabled-action", "Retry unavailable", {
    disabled: true,
    focusableWhenDisabled: true,
  }),
  button("bound-button", "Bound button", boundToggle),
  icon("bound-icon", "Bound icon", boundToggle),
  button("controlled-button", "Controlled button", controlledToggle),
  icon("controlled-icon", "Controlled icon", controlledToggle),
  button("disabled-toggle", "Disabled toggle", disabledToggle),
  icon("disabled-icon-toggle", "Disabled icon toggle", disabledToggle),
  button("native-disabled-toggle", "Native disabled toggle", {
    defaultPressed: true,
    disabled: true,
    toggle: true,
  }),
  button("hidden-action", "Hidden action", { attributes: { hidden: "" } }),
  icon("confirmed-icon", "Pin draft", { toggle: true, variant: "tonal" }),
];

export const invalidCases: readonly PilotCase[] = [
  icon("unnamed-icon"),
  button("text-toggle", "Text toggle request", {
    toggle: true,
    variant: "text",
  }),
];

export const mixedPilotCases: Readonly<
  Record<Framework, readonly PilotCase[]>
> = {
  react: [
    button("mixed-review", "Review edits", { toggle: true }),
    icon("mixed-pin", "Pin edits", { toggle: true }),
  ],
  svelte: [
    button("mixed-save", "Save draft", { toggle: true }),
    icon("mixed-flag", "Flag draft", { toggle: true }),
  ],
  web: [
    button("mixed-share", "Share article", { toggle: true }),
    icon("mixed-star", "Star article", { toggle: true }),
  ],
};

const toggleVariants = buttonDescription.options[0].values.filter(
  (variant) => variant !== "text"
);

export const pilotRows: readonly (readonly PilotCase[])[] =
  buttonDescription.options[1].values.flatMap((size) => [
    buttonDescription.options[0].values.map((variant) =>
      button(`button-${variant}-${size}`, `${variant} ${size}`, {
        size,
        variant,
      })
    ),
    toggleVariants.flatMap((variant) => [
      button(`toggle-${variant}-${size}-off`, `${variant} ${size} unselected`, {
        size,
        toggle: true,
        variant,
      }),
      button(`toggle-${variant}-${size}-on`, `${variant} ${size} selected`, {
        defaultPressed: true,
        size,
        toggle: true,
        variant,
      }),
    ]),
    iconButtonDescription.options[0].values.flatMap((variant) => [
      icon(`icon-${variant}-${size}`, `${variant} ${size} icon`, {
        size,
        variant,
      }),
      icon(
        `icon-toggle-${variant}-${size}`,
        `${variant} ${size} selected icon`,
        { defaultPressed: true, size, toggle: true, variant }
      ),
    ]),
  ]);

export const pilotGlyph = "M11 3h2v8h8v2h-8v8h-2v-8H3v-2h8z";

export const expressiveButtonRows: readonly (readonly PilotButton[])[] =
  buttonDescription.options[1].values.map((size) => [
    ...buttonDescription.options[0].values.map((variant) =>
      button(`button-square-${variant}-${size}`, `${variant} ${size} action`, {
        shape: "square",
        size,
        variant,
      })
    ),
    ...toggleVariants.map((variant) =>
      button(
        `button-square-toggle-${variant}-${size}`,
        `${variant} ${size} toggle`,
        { shape: "square", size, toggle: true, variant }
      )
    ),
  ]);

export const stretchedButton = button(
  "button-stretched",
  "Save this draft for later",
  { bookmark: true, shape: "square", toggle: true }
);

export const bookmarkOutline =
  "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15-5-2.2L7 18V5h10v13z";
export const bookmarkFilled =
  "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z";

export const expressiveIconRows: readonly (readonly PilotIcon[])[] =
  iconButtonDescription.options[1].values.map((size) =>
    (["narrow", "wide"] as const).flatMap((width) =>
      ([false, true] as const).map((toggle) => {
        const behavior = toggle ? "toggle" : "action";
        return icon(
          `icon-square-${width}-${size}-${behavior}`,
          `${size} ${width} square icon ${behavior}`,
          { shape: "square", size, toggle, width }
        );
      })
    )
  );

export const iconBookmark = icon("icon-bookmark", "Bookmark draft", {
  bookmark: true,
  shape: "square",
  toggle: true,
});

export const namedTooltip = {
  id: "icon-tooltip-hint",
  label: "Publish draft",
  text: "Publish for everyone",
};
