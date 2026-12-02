import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";
import {
  buttonAgentActions,
  buttonShapes,
  buttonSizes,
  optionAttribute,
  toggleValues,
} from "./options.js";

const variants = ["elevated", "filled", "tonal", "outlined", "text"] as const;

const cases = [
  { name: "Filled", options: {}, parts: { label: "Continue" } },
  {
    name: "Elevated",
    options: { variant: "elevated" },
    parts: { label: "Add item" },
  },
  {
    name: "Tonal",
    options: { variant: "tonal" },
    parts: { label: "Save draft" },
  },
  {
    name: "Outlined",
    options: { variant: "outlined" },
    parts: { label: "Details" },
  },
  { name: "Text", options: { variant: "text" }, parts: { label: "Cancel" } },
  {
    name: "Extra small",
    options: { size: "x-small" },
    parts: { label: "Add" },
  },
  { name: "Medium", options: { size: "medium" }, parts: { label: "Continue" } },
  { name: "Large", options: { size: "large" }, parts: { label: "Continue" } },
  {
    name: "Extra large",
    options: { size: "x-large" },
    parts: { label: "Continue" },
  },
  { name: "Toggle", options: { toggle: true }, parts: { label: "Follow" } },
] as const;

const options: readonly [
  ComponentOption<"variant", (typeof variants)[number]>,
  ComponentOption<"size", (typeof buttonSizes)[number]>,
  ComponentOption<"shape", (typeof buttonShapes)[number]>,
  ComponentOption<"toggle", (typeof toggleValues)[number]>,
] = [
  { default: "filled", name: "variant", values: variants },
  { default: "small", name: "size", values: buttonSizes },
  { default: "round", name: "shape", values: buttonShapes },
  { default: false, name: "toggle", values: toggleValues },
] as const;

const parts = [
  { marker: "button", name: "root", root: true, source: "foundation-library" },
  { marker: "button-surface", name: "surface", source: "library" },
  { marker: "button-label", name: "label", source: "library" },
  { marker: "button-leading-icon", name: "leading-icon", source: "library" },
  { marker: "button-trailing-icon", name: "trailing-icon", source: "library" },
] as const;

const rules = [
  {
    condition: "The text variant is used with toggle enabled.",
    name: "text-toggle",
    reportId: "button.text-toggle",
    safeDefault: { toggle: false },
  },
] as const;

interface ButtonDescription extends ComponentDescription {
  readonly cases: typeof cases;
  readonly options: typeof options;
  readonly parts: typeof parts;
  readonly rules: typeof rules;
}

export const buttonDescription: ButtonDescription = defineComponentDescription({
  agent: buttonAgentActions,
  attributes: [
    optionAttribute("variant", variants),
    optionAttribute("size", buttonSizes),
    optionAttribute("shape", buttonShapes),
    optionAttribute("toggle", toggleValues),
  ],
  cases,
  forms: { compact: "button", expanded: "button", medium: "button" },
  name: "button",
  options,
  parts,
  rules,
  status: "preview",
});

export type ButtonOptions = AdapterOptionsFor<typeof buttonDescription>;
