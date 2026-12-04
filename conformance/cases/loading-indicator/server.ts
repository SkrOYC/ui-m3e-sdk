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

import { renderLoadingIndicator } from "../../../packages/web/src/loading-indicator/server.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { LoadingIndicatorFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { examples, placements, sizeLabel, sizes } from "./shared.js";

const webCompositions = (): string => `
    <div data-loading-sizes="">
      ${sizes
        .map(
          (size) => `<div data-loading-size="${size}">
        ${renderLoadingIndicator({ label: sizeLabel(size, false) })}
        ${renderLoadingIndicator({ contained: true, label: sizeLabel(size, true) })}
      </div>`
        )
        .join("")}
    </div>
    <div data-loading-placement="action">
      <button type="button" aria-label="Scan device" aria-busy="true" disabled></button>
      ${renderLoadingIndicator(placements.action)}
    </div>
    <div data-loading-placement="tab">
      <a href="#library" aria-current="page">Library</a>
      ${renderLoadingIndicator(placements.tab)}
    </div>
    <div data-loading-placement="empty">${renderLoadingIndicator(placements.empty)}</div>
    <div data-loading-placement="overlay">
      <article id="library" aria-busy="true">Recent articles</article>
      ${renderLoadingIndicator(placements.overlay)}
    </div>`;

const renderers: Record<Framework, (compositions: boolean) => string> = {
  react: (compositions) =>
    renderToString(createElement(LoadingIndicatorFixture, { compositions })),
  svelte: (compositions) =>
    render(SvelteFixture, { props: { compositions } }).body,
  web: (compositions) =>
    compositions
      ? webCompositions()
      : examples.map(renderLoadingIndicator).join(""),
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find(
    (name) => path === `/cases/loading-indicator/${name}`
  );
  if (framework === undefined) {
    return undefined;
  }
  const compositions = params.has("compositions");
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const motionOption = params.get("motion");
  const motion =
    motionOption === "full" || motionOption === "reduced"
      ? motionOption
      : "auto";
  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto" data-ui-m3e-motion="${motion}">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Loading Indicator</title>
        <link rel="stylesheet" href="/cases/loading-indicator/fixture.css">
      </head>
      <body>
        <main data-loading-fixture="${framework}"${compositions ? ' data-loading-compositions=""' : ""}>${renderers[framework](compositions)}</main>
        <script type="module" src="/cases/loading-indicator/client.ts"></script>
      </body>
    </html>`;
};
