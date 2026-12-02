import { buttonMarkup, iconButtonMarkup } from "../server/buttons.js";
import type { MarkupNode } from "../server/markup.js";

const choice = <T extends string>(
  value: string | null,
  choices: readonly T[]
): T | undefined => choices.find((candidate) => candidate === value);

const elementFromMarkup = (document: Document, node: MarkupNode): Node => {
  if (typeof node === "string") {
    return document.createTextNode(node);
  }
  const element = document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attributes ?? {})) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  for (const child of node.children ?? []) {
    element.append(elementFromMarkup(document, child));
  }
  return element;
};

export const fillButton = (host: HTMLElement, iconOnly: boolean): void => {
  const excluded = new Set([
    "variant",
    "size",
    "shape",
    "width",
    "toggle",
    "pressed",
    "default-pressed",
    "disabled",
    "focusable-when-disabled",
    "type",
    "data-ui-m3e",
    "data-ui-m3e-wrapper",
  ]);
  const attributes = Object.fromEntries(
    [...host.attributes]
      .filter(({ name }) => !excluded.has(name) && !name.startsWith("on"))
      .map(({ name, value }) => [name, value])
  );
  const common = {
    attributes,
    defaultPressed: host.hasAttribute("default-pressed")
      ? host.getAttribute("default-pressed") !== "false"
      : undefined,
    disabled:
      host.hasAttribute("disabled") &&
      host.getAttribute("disabled") !== "false",
    focusableWhenDisabled:
      host.hasAttribute("focusable-when-disabled") &&
      host.getAttribute("focusable-when-disabled") !== "false",
    pressed: host.hasAttribute("pressed")
      ? host.getAttribute("pressed") !== "false"
      : undefined,
    shape: choice(host.getAttribute("shape"), ["round", "square"] as const),
    size: choice(host.getAttribute("size"), [
      "x-small",
      "small",
      "medium",
      "large",
      "x-large",
    ] as const),
    toggle:
      host.hasAttribute("toggle") && host.getAttribute("toggle") !== "false",
    type: choice(host.getAttribute("type"), [
      "button",
      "reset",
      "submit",
    ] as const),
  };
  const children = [...host.childNodes];
  const leading = children.filter(
    (node) =>
      node instanceof Element && node.getAttribute("slot") === "leading-icon"
  );
  const trailing = children.filter(
    (node) =>
      node instanceof Element && node.getAttribute("slot") === "trailing-icon"
  );
  const label = children.filter(
    (node) => !leading.includes(node) && !trailing.includes(node)
  );
  const markup = iconOnly
    ? iconButtonMarkup({
        ...common,
        icon: [],
        variant: choice(host.getAttribute("variant"), [
          "standard",
          "filled",
          "tonal",
          "outlined",
        ] as const),
        width: choice(host.getAttribute("width"), [
          "uniform",
          "narrow",
          "wide",
        ] as const),
      })
    : buttonMarkup({
        ...common,
        label: [],
        leadingIcon: leading.length > 0 ? [] : undefined,
        trailingIcon: trailing.length > 0 ? [] : undefined,
        variant: choice(host.getAttribute("variant"), [
          "elevated",
          "filled",
          "tonal",
          "outlined",
          "text",
        ] as const),
      });
  const wrapper = markup.children?.[0];
  if (wrapper === undefined) {
    throw new TypeError("Missing Foundation wrapper.");
  }
  const foundation = elementFromMarkup(host.ownerDocument, wrapper);
  if (!(foundation instanceof Element)) {
    throw new TypeError("Invalid Foundation wrapper.");
  }
  const content = foundation.querySelector(
    iconOnly
      ? '[data-ui-m3e="icon-button-icon"]'
      : '[data-ui-m3e="button-label"]'
  );
  if (content === null) {
    throw new TypeError("Missing control content.");
  }
  content.append(...(iconOnly ? children : label));
  foundation
    .querySelector('[data-ui-m3e="button-leading-icon"]')
    ?.append(...leading);
  foundation
    .querySelector('[data-ui-m3e="button-trailing-icon"]')
    ?.append(...trailing);
  host.removeAttribute("id");
  host.append(foundation);
};
