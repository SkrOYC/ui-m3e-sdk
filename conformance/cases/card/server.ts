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

import { renderCard } from "../../../packages/web/src/card/server.js";
import { frameworks } from "../../fixtures/shared.js";
import { Fixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { approvalReason, label, variants } from "./shared.js";

const text = (
  value: string
): { readonly tag: "span"; readonly children: readonly string[] } => ({
  children: [value],
  tag: "span",
});

const web = (): string =>
  [
    ...variants.map((variant) =>
      renderCard({
        attributes: { "data-static": variant },
        children: [text(variant)],
        variant,
      })
    ),
    renderCard({
      attributes: { "data-agent-confirm": approvalReason },
      children: [text(label)],
      clickable: true,
      variant: "elevated",
    }),
    renderCard({
      children: [text("Unavailable card")],
      clickable: true,
      disabled: true,
    }),
    '<output id="card-result" data-count="0"></output>',
  ].join("");

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/card/${name}`);
  if (framework === undefined) {
    return undefined;
  }
  const content = {
    react: () => renderToString(createElement(Fixture)),
    svelte: () => render(SvelteFixture).body,
    web,
  };
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  return `<!doctype html>
<html lang="en" dir="${direction}" data-ui-m3e-scheme="light" data-ui-m3e-motion="auto">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Card conformance</title>
    <link rel="stylesheet" href="/cases/card/fixture.css">
  </head>
  <body>
    <main data-card-fixture="${framework}">${content[framework]()}</main>
    <script type="module" src="/cases/card/client.ts"></script>
  </body>
</html>`;
};
