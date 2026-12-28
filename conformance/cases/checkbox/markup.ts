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

import type { MarkupElement } from "../../../packages/web/src/server/markup.js";
import {
  checkboxContainerAttributes,
  checkboxControlAttributes,
  checkboxFieldAttributes,
  checkboxIconAttributes,
  checkboxIconPaths,
  checkboxInputAttributes,
  checkboxLabelAttributes,
  checkboxStateLayerAttributes,
} from "./shared.js";
import type { CheckboxGroupRole, CheckboxSpecimen } from "./shared.js";

const glyphMarkup = (kind: "check" | "dash"): MarkupElement => ({
  attributes: {
    "data-checkbox-glyph": kind,
    d: checkboxIconPaths[kind],
    pathLength: "1",
  },
  tag: "path",
});

export const checkboxMarkup = (
  specimen: CheckboxSpecimen,
  groupRole?: CheckboxGroupRole,
  host?: {
    readonly id: string;
    readonly attributes: Readonly<Record<string, string | undefined>>;
  }
): MarkupElement => {
  const field: MarkupElement = {
    attributes: checkboxFieldAttributes(specimen, groupRole),
    children: [
      {
        attributes: checkboxControlAttributes,
        children: [
          {
            attributes: checkboxInputAttributes(specimen),
            tag: "input",
          },
          {
            attributes: checkboxStateLayerAttributes,
            tag: "span",
          },
          {
            attributes: checkboxContainerAttributes,
            children: [
              {
                attributes: checkboxIconAttributes,
                children: [glyphMarkup("check"), glyphMarkup("dash")],
                tag: "svg",
              },
            ],
            tag: "span",
          },
        ],
        tag: "span",
      },
      {
        attributes: checkboxLabelAttributes,
        children: [specimen.label],
        tag: "span",
      },
    ],
    tag: "label",
  };
  if (host === undefined) {
    return field;
  }
  return {
    attributes: {
      ...host.attributes,
      "data-checkbox-host": host.id,
      "data-ui-m3e": "checkbox-host",
      "data-ui-m3e-wrapper": "",
    },
    children: [field],
    tag: "ui-m3e-checkbox",
  };
};
