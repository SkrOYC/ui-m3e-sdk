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

import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { render } from "svelte/server";

import { renderMarkup } from "../../../packages/web/src/server/markup.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { Fixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { checkboxMarkup } from "./markup.js";
import {
  checkboxGroupAttributes,
  compactSpecimens,
  densityLevels,
  densitySpecimen,
  expandedSpecimens,
  formFields,
  formId,
  formOutputId,
  groupDefinitions,
  motionSpecimens,
  stateSpecimens,
} from "./shared.js";
import type { CheckboxGroupRole, CheckboxSpecimen } from "./shared.js";

const webCheckbox = (
  specimen: CheckboxSpecimen,
  groupRole?: CheckboxGroupRole
): string =>
  renderMarkup(
    checkboxMarkup(specimen, groupRole, {
      attributes: {},
      id: specimen.id,
    })
  );

const webSection = (id: string, title: string, content: string): string =>
  `<section data-checkbox-section="${id}" aria-label="${title}"><h2>${title}</h2>${content}</section>`;

const webFixture = (): string =>
  [
    webSection(
      "states",
      "Checkbox states",
      `<div data-checkbox-grid>${stateSpecimens.map((specimen) => webCheckbox(specimen)).join("")}</div>`
    ),
    webSection(
      "motion",
      "Checkbox motion",
      `<div data-checkbox-grid>${motionSpecimens.map((specimen) => webCheckbox(specimen)).join("")}</div>`
    ),
    webSection(
      "groups",
      "Checkbox groups",
      groupDefinitions
        .map((group) => {
          const attributes = checkboxGroupAttributes(group.id);
          return `<fieldset data-checkbox-group="${group.id}" data-ui-m3e="${attributes["data-ui-m3e"]}"><legend>${group.legend}</legend>${webCheckbox(group.parent, "parent")}<div data-checkbox-children>${group.children.map((specimen) => webCheckbox(specimen, "child")).join("")}</div></fieldset>`;
        })
        .join("")
    ),
    webSection(
      "form",
      "Checkbox form",
      `<form id="${formId}" data-checkbox-form="">${formFields.map((specimen) => webCheckbox(specimen)).join("")}<div data-checkbox-actions><button type="submit">Submit choices</button><button type="reset">Reset choices</button></div></form><output id="${formOutputId}" data-checkbox-result=""></output>`
    ),
    webSection(
      "adaptive",
      "Adaptive checkbox arrangements",
      `<div data-checkbox-adaptive><div data-checkbox-pane="compact"><h3>Compact window</h3><div data-checkbox-list>${compactSpecimens.map((specimen) => webCheckbox(specimen)).join("")}</div></div><div data-checkbox-pane="expanded"><h3>Expanded window</h3><div data-checkbox-list>${expandedSpecimens.map((specimen) => webCheckbox(specimen)).join("")}</div></div><div><h3>Density levels</h3><div data-checkbox-density>${densityLevels.map((level) => `<div data-ui-m3e-density="${level}">${webCheckbox(densitySpecimen(level))}</div>`).join("")}</div></div></div>`
    ),
  ].join("");

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find(
    (name) => path === `/cases/checkbox/${name}`
  );
  if (framework === undefined) {
    return undefined;
  }
  const content: Record<Framework, () => string> = {
    react: () => renderToString(createElement(Fixture)),
    svelte: () => render(SvelteFixture).body,
    web: webFixture,
  };
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const schemeOption = params.get("scheme");
  const scheme =
    schemeOption === "dark" || schemeOption === "auto" ? schemeOption : "light";
  const motionOption = params.get("motion");
  const motion =
    motionOption === "full" || motionOption === "reduced"
      ? motionOption
      : "auto";
  return `<!doctype html>
<html lang="en" dir="${direction}" data-ui-m3e-scheme="${scheme}" data-ui-m3e-motion="${motion}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Checkbox conformance</title>
    <link rel="stylesheet" href="/cases/checkbox/fixture.css">
  </head>
  <body>
    <main data-checkbox-fixture="${framework}">${content[framework]()}</main>
    <script type="module" src="/cases/checkbox/client.ts"></script>
  </body>
</html>`;
};
