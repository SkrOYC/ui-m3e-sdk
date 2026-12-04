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
import { filterMarkup, sheetMarkup } from "./composed.js";
import { MenuFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { fixtureEntries, fixtureIcon, items, menuLabel } from "./shared.js";
import type { FixtureOptions } from "./shared.js";

const placements = new Set(["edge", "edge-start", "top-end", "mid-end"]);
const compositions = {
  filter: { markup: filterMarkup, library: "combobox" },
  sheet: { markup: sheetMarkup, library: "menu" },
};

const settingsAttributes = (params: URLSearchParams): string => {
  const motion = params.get("region");
  const density = params.get("density");
  const motionAttribute =
    motion === "full" || motion === "reduced"
      ? ` data-ui-m3e-motion="${motion}"`
      : "";
  const densityAttribute =
    density === "-1" || density === "-2" || density === "-3"
      ? ` data-ui-m3e-density="${density}"`
      : "";
  return motionAttribute + densityAttribute;
};

const renderers: Record<Framework, (options: FixtureOptions) => string> = {
  react: (options) => renderToString(createElement(MenuFixture, options)),
  svelte: (options) => render(SvelteFixture, { props: options }).body,
  web: (options) =>
    renderMenu({
      ...options,
      id: "menu-fixture",
      label: menuLabel,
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
  const composition =
    framework === "web" && (requested === "filter" || requested === "sheet")
      ? compositions[requested]
      : undefined;
  const variant = placements.has(requested) ? requested : "default";
  const open = params.get("open") === "true";
  const controlled = params.get("controlled") === "true";
  const content =
    requested === "expressive" || requested === "long" ? requested : "default";
  const palette = params.get("variant") === "vibrant" ? "vibrant" : "standard";
  const invoker = params.get("invoker") === "context" ? "context" : "button";
  const motion = params.get("motion") === "instant" ? "instant" : "animated";
  const options: FixtureOptions = {
    defaultOpen: controlled ? undefined : open,
    open: controlled ? open : undefined,
    controlled,
    invoker,
    variant: palette,
    motion,
    items: fixtureEntries[content] ?? items,
  };

  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Menu</title>
        <link rel="stylesheet" href="/cases/menu/fixture.css">
      </head>
      <body data-case="${variant}">
        <main data-menu-fixture="${framework}" data-default-open="${open}" data-controlled="${controlled}" data-menu-case="${content}" data-palette="${palette}" data-invoker="${invoker}" data-motion="${motion}"${settingsAttributes(params)}>${composition?.markup ?? renderers[framework](options)}</main>
        <button type="button" id="outside">Outside control</button>
        ${
          composition === undefined
            ? '<script type="module" src="/cases/menu/client.ts"></script>'
            : `<script type="module">import "@ui-sdk/web/${composition.library}"; document.querySelector("main").dataset.ready = "";</script>`
        }
      </body>
    </html>`;
};
