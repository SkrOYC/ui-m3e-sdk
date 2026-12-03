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

import { renderMenu } from "../../../packages/web/src/menu/server.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { MenuFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { fixtureIcon, items, menuLabel } from "./shared.js";

const placements = new Set(["edge", "edge-start", "top-end", "mid-end"]);

const renderers: Record<Framework, (defaultOpen: boolean) => string> = {
  react: (defaultOpen) =>
    renderToString(createElement(MenuFixture, { defaultOpen })),
  svelte: (defaultOpen) =>
    render(SvelteFixture, { props: { defaultOpen } }).body,
  web: (defaultOpen) =>
    renderMenu({
      id: "menu-fixture",
      defaultOpen,
      label: menuLabel,
      items,
      icon: fixtureIcon,
    }),
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/menu/${name}`);
  if (framework === undefined) {
    return undefined;
  }
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const requested = params.get("case") ?? "";
  const variant = placements.has(requested) ? requested : "default";
  const open = params.get("open") === "true";

  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Menu</title>
        <link rel="stylesheet" href="/cases/menu/fixture.css">
      </head>
      <body data-case="${variant}">
        <main data-menu-fixture="${framework}" data-default-open="${open}">${renderers[framework](open)}</main>
        <button type="button" id="outside">Outside control</button>
        <script type="module" src="/cases/menu/client.ts"></script>
      </body>
    </html>`;
};
