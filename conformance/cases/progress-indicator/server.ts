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
import { renderProgress, renderWebProgress } from "./markup.js";
import {
  adaptivePanes,
  progressSections,
  transitionControlAttributes,
} from "./shared.js";
import type { ProgressSpecimen } from "./shared.js";

const sampleMarkup = (
  specimen: ProgressSpecimen,
  framework: Framework
): string => {
  const control = transitionControlAttributes(specimen);
  const button =
    specimen.transition === undefined || control === undefined
      ? ""
      : `<button${Object.entries(control)
          .map(([name, value]) => ` ${name}="${value}"`)
          .join("")}>${specimen.transition.actionLabel}</button>`;
  const indicator =
    framework === "web"
      ? renderWebProgress(specimen)
      : renderProgress(specimen);
  return `<div data-progress-sample="${specimen.id}">${indicator}${button}</div>`;
};

const webFixture = (): string => {
  const sections = progressSections
    .map((section) => {
      const layout =
        section.variant === "adaptive"
          ? `<div data-progress-adaptive="">${adaptivePanes
              .map(
                (pane) =>
                  `<div data-progress-pane="${pane.id}"><h3>${pane.title}</h3><div data-progress-samples="">${pane.specimens.map((specimen) => sampleMarkup(specimen, "web")).join("")}</div></div>`
              )
              .join("")}</div>`
          : `<div data-progress-layout="${section.variant}" data-progress-samples="">${section.specimens.map((specimen) => sampleMarkup(specimen, "web")).join("")}</div>`;
      return `<section data-progress-section="${section.id}" aria-label="${section.title}"><h2>${section.title}</h2>${layout}</section>`;
    })
    .join("");
  return `${sections}<output aria-live="polite" data-count="0" id="progress-result"></output>`;
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find(
    (name) => path === `/cases/progress-indicator/${name}`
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
    <title>Progress Indicator conformance</title>
    <link rel="stylesheet" href="/cases/progress-indicator/fixture.css">
  </head>
  <body>
    <main data-progress-fixture="${framework}">${content[framework]()}</main>
    <script type="module" src="/cases/progress-indicator/client.ts"></script>
  </body>
</html>`;
};
