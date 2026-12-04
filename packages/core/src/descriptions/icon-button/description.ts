import {
  buttonAgentActions,
  buttonShapes,
  buttonSizes,
  optionAttribute,
  toggleValues,
} from "../button/options.js";
import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";

const variants = ["standard", "filled", "tonal", "outlined"] as const;
const widths = ["uniform", "narrow", "wide"] as const;

const cases = [
  {
    name: "Standard",
    options: { variant: "standard" },
    parts: { icon: "Settings" },
  },
  { name: "Filled", options: {}, parts: { icon: "Add" } },
  { name: "Tonal", options: { variant: "tonal" }, parts: { icon: "Search" } },
  {
    name: "Outlined",
    options: { variant: "outlined" },
    parts: { icon: "Edit" },
  },
  { name: "Toggle", options: { toggle: true }, parts: { icon: "Bookmark" } },
  {
    name: "Narrow",
    options: { size: "x-small", width: "narrow" },
    parts: { icon: "Close" },
  },
  {
    name: "Wide",
    options: { size: "x-large", width: "wide" },
    parts: { icon: "Next" },
  },
] as const;

const options: readonly [
  ComponentOption<"variant", (typeof variants)[number]>,
  ComponentOption<"size", (typeof buttonSizes)[number]>,
  ComponentOption<"shape", (typeof buttonShapes)[number]>,
  ComponentOption<"width", (typeof widths)[number]>,
  ComponentOption<"toggle", (typeof toggleValues)[number]>,
] = [
  { default: "filled", name: "variant", values: variants },
  { default: "small", name: "size", values: buttonSizes },
  { default: "round", name: "shape", values: buttonShapes },
  { default: "uniform", name: "width", values: widths },
  { default: false, name: "toggle", values: toggleValues },
] as const;

const parts = [
  {
    marker: "icon-button",
    name: "root",
    root: true,
    source: "foundation-library",
  },
  { marker: "icon-button-surface", name: "surface", source: "library" },
  { marker: "icon-button-icon", name: "icon", source: "library" },
] as const;

const rules = [
  {
    condition: "The icon button has no accessible name.",
    name: "missing-accessible-name",
    reportId: "icon-button.missing-accessible-name",
    safeDefault: { accessibleName: null },
  },
] as const;

interface IconButtonDescription extends ComponentDescription {
  readonly cases: typeof cases;
  readonly options: typeof options;
  readonly parts: typeof parts;
  readonly rules: typeof rules;
}

export const iconButtonDescription: IconButtonDescription =
  defineComponentDescription({
    agent: buttonAgentActions,
    attributes: [
      optionAttribute("variant", variants),
      optionAttribute("size", buttonSizes),
      optionAttribute("shape", buttonShapes),
      optionAttribute("width", widths),
      optionAttribute("toggle", toggleValues),
    ],
    cases,
    forms: {
      compact: "icon-button",
      expanded: "icon-button",
      medium: "icon-button",
    },
    name: "icon-button",
    options,
    parts,
    rules,
    status: "preview",
  });

export type IconButtonOptions = AdapterOptionsFor<typeof iconButtonDescription>;
