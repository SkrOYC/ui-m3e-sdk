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
import {
  albumDestination,
  albumLabel,
  approvalReason,
  label,
  schemes,
  unavailableAlbumLabel,
  variants,
} from "./shared.js";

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
    renderCard({
      attributes: { "aria-disabled": "true", hidden: "" },
      children: ["Authored unavailable"],
      href: "#aria-details",
    }),
    '<output id="card-result" data-count="0"></output>',
    ...schemes.map((scheme) =>
      [
        `<section data-ui-m3e-scheme="${scheme}" aria-label="${scheme}">`,
        ...variants.map((variant) =>
          renderCard({
            attributes: { "data-sample": "interactive" },
            children: [text(`${variant} action`)],
            clickable: true,
            variant,
          })
        ),
        ...variants.map((variant) =>
          renderCard({
            attributes: { "data-sample": "disabled" },
            children: [text(`${variant} unavailable`)],
            clickable: true,
            disabled: true,
            variant,
          })
        ),
        ...variants.map((variant) =>
          renderCard({
            attributes: { "data-ui-m3e-card-dragged": "" },
            children: [text(`${variant} dragged`)],
            variant,
          })
        ),
        "</section>",
      ].join("")
    ),
    '<section data-composition="" aria-label="Albums">',
    renderCard({ href: albumDestination, children: [text(albumLabel)] }),
    renderCard({
      href: albumDestination,
      disabled: true,
      children: [text(unavailableAlbumLabel)],
    }),
    renderCard({
      children: [
        {
          tag: "details",
          children: [
            { tag: "summary", children: ["Show credits"] },
            { tag: "p", children: ["Written and recorded by the band."] },
          ],
        },
        {
          tag: "a",
          attributes: { href: albumDestination },
          children: ["Read liner notes"],
        },
      ],
      variant: "outlined",
    }),
    '<ol data-card-collection="" aria-label="Album order">',
    '<li data-collection-item="first" draggable="true">',
    renderCard({ children: [text("First album")], variant: "elevated" }),
    '</li><li data-collection-item="second" draggable="true">',
    renderCard({ children: [text("Second album")], variant: "filled" }),
    "</li></ol>",
    '<button type="button" data-reorder="">Swap album order</button>',
    '<h2 id="album-notes" tabindex="-1">Album notes</h2>',
    "</section>",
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
