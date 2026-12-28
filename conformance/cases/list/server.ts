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

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { Fixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { renderList } from "./markup.js";
import {
  compactAdaptive,
  expandedAdaptiveLeft,
  expandedAdaptiveRight,
  fluidAdaptive,
  listSections,
  surfaceFor,
} from "./shared.js";
import type { ListSpecimen } from "./shared.js";

const sample = (specimen: ListSpecimen): string =>
  `<div data-list-panel="${surfaceFor(specimen.variant)}" data-list-sample="${specimen.id}">${renderList(specimen)}</div>`;

const webFixture = (): string =>
  [
    ...listSections.map(
      (section) =>
        `<section data-list-layout="${section.layout}" data-list-section="${section.id}" aria-label="${section.title}"><h2>${section.title}</h2><div data-list-samples>${section.specimens.map(sample).join("")}</div></section>`
    ),
    '<section data-list-layout="adaptive" data-list-section="adaptive" aria-label="Adaptive list layouts"><h2>Adaptive list layouts</h2><div data-list-adaptive><div data-list-pane="compact"><h3>Compact window</h3><div data-list-panel="surface">',
    renderList(compactAdaptive),
    '</div></div><div data-list-pane="expanded"><h3>Expanded window</h3><div data-list-columns><div data-list-column data-list-panel="surface">',
    renderList(expandedAdaptiveLeft),
    '</div><div data-list-column data-list-panel="surface">',
    renderList(expandedAdaptiveRight),
    '</div></div></div><div data-list-pane="fluid"><h3>Fluid window</h3><div data-list-fluid data-list-panel="lowest">',
    renderList(fluidAdaptive),
    "</div></div></div></section>",
    '<output id="list-result" data-count="0"></output>',
  ].join("");

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/list/${name}`);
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
    <title>Lists conformance</title>
    <link rel="stylesheet" href="/cases/list/fixture.css">
  </head>
  <body>
    <main data-list-fixture="${framework}">${content[framework]()}</main>
    <script type="module" src="/cases/list/client.ts"></script>
  </body>
</html>`;
};
