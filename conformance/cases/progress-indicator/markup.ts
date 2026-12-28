/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { renderMarkup } from "../../../packages/web/src/server/markup.js";
import type {
  MarkupElement,
  MarkupNode,
} from "../../../packages/web/src/server/markup.js";
import { progressButton } from "./pinned.js";
import { progressModel } from "./shared.js";
import type {
  ProgressModel,
  ProgressPart,
  ProgressSpecimen,
} from "./shared.js";

const partMarkup = (part: ProgressPart): MarkupElement => {
  const children: MarkupNode[] | undefined =
    part.values === undefined
      ? undefined
      : [
          {
            attributes: {
              attributeName: "d",
              calcMode: "linear",
              dur: "1s",
              repeatCount: "indefinite",
              values: part.values.join(";"),
            },
            tag: "animate",
          },
        ];
  return {
    ...(children === undefined ? {} : { children }),
    tag: "path",
    attributes: {
      "aria-hidden": "true",
      "data-progress-piece": part.piece,
      "data-ui-m3e":
        part.role === "active" ? "progress-active" : "progress-track",
      d: part.d,
    },
  };
};

const pathsMarkup = (model: ProgressModel): MarkupNode[] => {
  const track = model.track.map((part) => partMarkup(part));
  const active = model.active.map((part) => partMarkup(part));
  const paths: MarkupNode[] = [...track, ...active];
  if (model.geometry.kind === "circular" && model.rotations) {
    return [
      {
        attributes: { "data-progress-rotation": "global" },
        children: [
          {
            attributes: { "data-progress-rotation": "extra" },
            children: paths,
            tag: "g",
          },
        ],
        tag: "g",
      },
    ];
  }
  return paths;
};

const visualMarkup = (model: ProgressModel): MarkupElement => {
  const children = pathsMarkup(model);
  if (model.stop !== undefined) {
    children.push({
      attributes: {
        "aria-hidden": "true",
        "data-ui-m3e": "progress-stop",
        cx: String(model.stop.cx),
        cy: String(model.stop.cy),
        r: String(model.stop.r),
      },
      tag: "circle",
    });
  }
  return {
    attributes: {
      "aria-hidden": "true",
      focusable: "false",
      viewBox: model.viewBox,
    },
    children,
    tag: "svg",
  };
};

export const indicatorMarkup = (specimen: ProgressSpecimen): MarkupElement => {
  const model = progressModel(specimen);
  return {
    attributes: model.rootAttributes,
    children: [visualMarkup(model)],
    tag: "div",
  };
};

const buttonIconMarkup = (): MarkupElement => ({
  attributes: {
    "aria-hidden": "true",
    "data-progress-button-icon": "",
  },
  children: [
    {
      attributes: {
        "aria-hidden": "true",
        focusable: "false",
        viewBox: "0 0 24 24",
      },
      children: [{ attributes: { d: progressButton.iconPath }, tag: "path" }],
      tag: "svg",
    },
  ],
  tag: "span",
});

export const progressMarkup = (specimen: ProgressSpecimen): MarkupElement => {
  const model = progressModel(specimen);
  const indicator = indicatorMarkup(specimen);
  if (model.button === undefined) {
    return indicator;
  }
  return {
    attributes: model.button.attributes,
    children: [
      buttonIconMarkup(),
      {
        attributes: { "data-progress-button-label": "" },
        children: [model.button.label],
        tag: "span",
      },
      indicator,
    ],
    tag: "button",
  };
};

export const renderProgress = (specimen: ProgressSpecimen): string =>
  renderMarkup(progressMarkup(specimen));

export const hostAttributes = (
  specimen: ProgressSpecimen
): Record<string, string | undefined> => ({
  "data-progress-host": specimen.id,
  "data-ui-m3e-wrapper": "",
  kind: specimen.kind,
  label: specimen.label,
  ...(specimen.context === undefined ? {} : { context: specimen.context }),
  ...(specimen.dual === true ? { dual: "true" } : {}),
  ...(specimen.size === undefined ? {} : { size: String(specimen.size) }),
  state: specimen.state,
  ...(specimen.thickness === undefined
    ? {}
    : { thickness: String(specimen.thickness) }),
  ...(specimen.treatment === undefined
    ? {}
    : { treatment: specimen.treatment }),
  ...(specimen.value === undefined ? {} : { value: String(specimen.value) }),
  ...(specimen.width === undefined ? {} : { width: String(specimen.width) }),
});

export const webProgressMarkup = (
  specimen: ProgressSpecimen
): MarkupElement => {
  const model = progressModel(specimen);
  const host: MarkupElement = {
    attributes: hostAttributes(specimen),
    children: [indicatorMarkup(specimen)],
    tag: "ui-m3e-progress-indicator",
  };
  if (model.button === undefined) {
    return host;
  }
  return {
    attributes: model.button.attributes,
    children: [
      buttonIconMarkup(),
      {
        attributes: { "data-progress-button-label": "" },
        children: [model.button.label],
        tag: "span",
      },
      host,
    ],
    tag: "button",
  };
};

export const renderWebProgress = (specimen: ProgressSpecimen): string =>
  renderMarkup(webProgressMarkup(specimen));
