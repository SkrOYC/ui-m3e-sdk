import {
  buttonMarkup,
  iconButtonMarkup,
  renderAheadOfTime,
} from "@ui-m3e-sdk/web/server";
import type { MarkupNode } from "@ui-m3e-sdk/web/server";

import {
  invalidCases,
  pilotGlyph,
  pilotRows,
  primaryCases,
} from "./pilot-cases.js";
import type { PilotCase } from "./pilot-cases.js";

const glyph: readonly MarkupNode[] = [
  {
    tag: "svg",
    attributes: {
      fill: "currentColor",
      height: "1em",
      viewBox: "0 0 24 24",
      width: "1em",
    },
    children: [{ tag: "path", attributes: { d: pilotGlyph } }],
  },
];

const control = (specimen: PilotCase): MarkupNode => {
  const attributes = { ...specimen.attributes, id: specimen.id };
  if (specimen.family === "button") {
    return buttonMarkup({
      ...specimen,
      attributes,
      label: [specimen.label],
      leadingIcon: specimen.icons === true ? glyph : undefined,
      trailingIcon: specimen.icons === true ? glyph : undefined,
    });
  }
  return iconButtonMarkup({ ...specimen, attributes, icon: glyph });
};

const primary = (specimen: PilotCase): readonly MarkupNode[] => {
  const element = control(specimen);
  if (specimen.id === "primary-icon-toggle") {
    return [
      {
        tag: "span",
        attributes: { id: "icon-label" },
        children: ["Follow topic"],
      },
      element,
    ];
  }
  if (specimen.id === "confirmed-icon") {
    return [
      {
        tag: "div",
        attributes: { "data-agent-confirm": "Pin the draft" },
        children: [element],
      },
    ];
  }
  return [element];
};

export const renderWebPilot = (broken: boolean): string =>
  renderAheadOfTime([
    {
      tag: "section",
      attributes: { "aria-label": "Pilot controls" },
      children: [
        ...primaryCases.flatMap(primary),
        ...(broken ? invalidCases.map(control) : []),
      ],
    },
    {
      tag: "section",
      attributes: { "aria-label": "Button scales and variants" },
      children: pilotRows.map((specimens) => ({
        tag: "div",
        attributes: { class: "pilot-row" },
        children: specimens.map(control),
      })),
    },
  ]);

export const renderWebPilotControls = (cases: readonly PilotCase[]): string =>
  renderAheadOfTime(cases.map(control));
