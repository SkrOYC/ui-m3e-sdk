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
import { renderFab } from "./markup.js";
import {
  adaptiveSpecimens,
  colorSpecimens,
  extendedSpecimens,
  sizeSpecimens,
} from "./shared.js";
import type { FabProps } from "./shared.js";

const webSection = (
  name: string,
  label: string,
  specimens: readonly FabProps[]
): string =>
  `<section data-fab-section="${name}" aria-label="${label}"><h2>${label}</h2>${specimens.map(renderFab).join("")}</section>`;

const webFixture = (): string =>
  [
    webSection("sizes", "FAB sizes", sizeSpecimens),
    webSection("colors", "FAB color styles", colorSpecimens),
    webSection("extended", "Extended FABs", extendedSpecimens),
    `<section data-fab-section="adaptive" aria-label="Adaptive FAB placement"><h2>Adaptive FAB placement</h2><div data-fab-pane="compact"><span>Compact window</span>${renderFab(adaptiveSpecimens.compact)}</div><div data-fab-pane="expanded"><span>Expanded window</span>${renderFab(adaptiveSpecimens.expanded)}</div></section>`,
    '<output id="fab-result" data-count="0"></output>',
  ].join("");

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/fab/${name}`);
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
    <title>FAB conformance</title>
    <link rel="stylesheet" href="/cases/fab/fixture.css">
  </head>
  <body>
    <main data-fab-fixture="${framework}">${content[framework]()}</main>
    <script type="module" src="/cases/fab/client.ts"></script>
  </body>
</html>`;
};
