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

import { renderNavigation } from "../../../packages/web/src/navigation/server.js";
import type { MarkupElement } from "../../../packages/web/src/server/markup.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { NavigationFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import type { NavigationScenario } from "./shared.js";
import {
  closeLabel,
  confirmation,
  drawerId,
  drawerLabel,
  expandedLabel,
  fixtureOptions,
  navigationLabel,
  openLabel,
  scenarioFor,
} from "./shared.js";

const webHeader = (
  scenario: NavigationScenario
): readonly MarkupElement[] | undefined => {
  if (scenario !== "standard" && scenario !== "modal") {
    return undefined;
  }
  return [
    {
      tag: "button",
      attributes:
        scenario === "standard"
          ? {
              type: "button",
              "aria-expanded": "false",
              "aria-label": "Toggle rail",
              "data-toggle-nav": "",
            }
          : {
              type: "button",
              "aria-label": closeLabel,
              "data-close-nav": "",
            },
      children: [scenario === "standard" ? "☰" : "×"],
    },
    {
      tag: "button",
      attributes: {
        type: "button",
        "aria-label": "Compose",
        "data-compose": "",
      },
      children: [
        {
          tag: "span",
          attributes: { "aria-hidden": "true" },
          children: ["+"],
        },
        {
          tag: "span",
          attributes: { "data-compose-label": "" },
          children: ["Compose"],
        },
      ],
    },
  ];
};

const renderers: Record<Framework, (scenario: NavigationScenario) => string> = {
  react: (scenario) =>
    renderToString(createElement(NavigationFixture, { scenario })),
  svelte: (scenario) => render(SvelteFixture, { props: { scenario } }).body,
  web: (scenario) => {
    const options = fixtureOptions(scenario);
    if (scenario === "paired") {
      const rail = renderNavigation({
        ...options,
        value: "home",
        label: navigationLabel,
        header: [
          {
            tag: "button",
            attributes: {
              type: "button",
              "data-open-nav": "",
              "aria-label": openLabel,
              "aria-haspopup": "dialog",
              "aria-controls": drawerId,
            },
            children: ["☰"],
          },
        ],
      });
      const drawer = renderNavigation({
        destinations: options.destinations,
        layout: "expanded-rail",
        value: "home",
        label: expandedLabel,
        header: [
          {
            tag: "button",
            attributes: {
              type: "button",
              "data-close-nav": "",
              "aria-label": closeLabel,
            },
            children: ["×"],
          },
        ],
      });
      return `${rail}<dialog id="${drawerId}" data-ui-m3e="navigation-modal" aria-label="${drawerLabel}">${drawer}</dialog>`;
    }
    return renderNavigation({
      ...options,
      "data-agent-confirm": confirmation,
      header: webHeader(scenario),
      label: navigationLabel,
      layout: scenario === "standard" ? "rail" : options.layout,
    });
  },
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find(
    (name) => path === `/cases/navigation/${name}`
  );
  if (framework === undefined) {
    return undefined;
  }
  const scenario = scenarioFor(params.get("scenario"));
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const target = scenario === "default" ? "main" : "div";
  const navigation = `<${target} data-navigation-fixture="${framework}">${renderers[framework](scenario)}</${target}>`;
  const opener =
    scenario === "modal"
      ? `<button type="button" data-open-nav aria-haspopup="dialog" aria-controls="${drawerId}">${openLabel}</button>`
      : "";
  const shell =
    fixtureOptions(scenario).mediumForm === "horizontal-bar"
      ? "medium"
      : scenario;
  const content = `<main data-main-content tabindex="0">${opener}<h1>Workspace</h1><button type="button">Refresh content</button><div data-content-body></div><p>End of content</p></main>`;
  const modal = `<dialog id="${drawerId}" data-ui-m3e="navigation-modal" aria-label="${drawerLabel}">${navigation}</dialog>`;
  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto" data-ui-m3e-motion="auto">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Adaptive Navigation</title>
        <link rel="stylesheet" href="/cases/navigation/fixture.css">
      </head>
      <body>
        ${scenario === "default" ? navigation : `<div data-navigation-shell="${shell}">${scenario === "modal" ? modal : navigation}${content}</div>`}
        <script type="module" src="/cases/navigation/client.ts"></script>
      </body>
    </html>`;
};
