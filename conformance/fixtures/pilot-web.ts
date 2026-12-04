import {
  buttonMarkup,
  iconButtonMarkup,
  renderAheadOfTime,
} from "@ui-m3e-sdk/web/server";
import type { MarkupNode } from "@ui-m3e-sdk/web/server";

import {
  bookmarkFilled,
  bookmarkOutline,
  expressiveButtonRows,
  expressiveIconRows,
  iconBookmark,
  invalidCases,
  namedTooltip,
  pilotGlyph,
  pilotRows,
  primaryCases,
  stretchedButton,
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

const bookmark: readonly MarkupNode[] = [
  { state: "off", path: bookmarkOutline },
  { state: "on", path: bookmarkFilled },
].map(({ state, path }) => ({
  tag: "svg",
  attributes: {
    "data-pilot-glyph": state,
    fill: "currentColor",
    height: "1em",
    viewBox: "0 0 24 24",
    width: "1em",
  },
  children: [{ tag: "path", attributes: { d: path } }],
}));

const control = (specimen: PilotCase): MarkupNode => {
  const attributes = { ...specimen.attributes, id: specimen.id };
  if (specimen.family === "button") {
    const leadingIcon = specimen.icons === true ? glyph : undefined;
    return buttonMarkup({
      ...specimen,
      attributes,
      label: [specimen.label],
      leadingIcon: specimen.bookmark === true ? bookmark : leadingIcon,
      trailingIcon: specimen.icons === true ? glyph : undefined,
    });
  }
  return iconButtonMarkup({
    ...specimen,
    attributes,
    icon: specimen.bookmark === true ? bookmark : glyph,
  });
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

const tooltipCase: MarkupNode = {
  tag: "section",
  attributes: { "aria-label": "Icon Button tooltip" },
  children: [
    {
      tag: "ui-tooltip",
      attributes: { type: "description" },
      children: [
        {
          tag: "ui-tooltip-trigger",
          children: [
            iconButtonMarkup({
              attributes: {
                "aria-describedby": namedTooltip.id,
                "aria-label": namedTooltip.label,
              },
              icon: glyph,
            }),
          ],
        },
        {
          tag: "ui-tooltip-content",
          attributes: {
            class: "pilot-tooltip",
            hidden: "",
            id: namedTooltip.id,
            role: "tooltip",
            side: "bottom",
          },
          children: [namedTooltip.text],
        },
      ],
    },
  ],
};

export const renderWebPilot = (broken: boolean, tooltip = false): string =>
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
    {
      tag: "section",
      attributes: { "aria-label": "Square Button and button content" },
      children: [
        ...expressiveButtonRows.map((specimens) => ({
          tag: "div",
          attributes: { class: "pilot-row" },
          children: specimens.map(control),
        })),
        {
          tag: "div",
          attributes: { class: "pilot-stretched" },
          children: [control(stretchedButton)],
        },
      ],
    },
    {
      tag: "section",
      attributes: { "aria-label": "Square Icon Button widths and content" },
      children: [
        ...expressiveIconRows.map((specimens) => ({
          tag: "div",
          attributes: { class: "pilot-row" },
          children: specimens.map(control),
        })),
        control(iconBookmark),
      ],
    },
    ...(tooltip ? [tooltipCase] : []),
  ]);

export const renderWebPilotControls = (cases: readonly PilotCase[]): string =>
  renderAheadOfTime(cases.map(control));
