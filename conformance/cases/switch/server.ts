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

import { renderSwitch } from "../../../packages/web/src/switch/server.js";
import { frameworks } from "../../fixtures/shared.js";
import { Fixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import {
  alertsSetting,
  backupSetting,
  densities,
  formId,
  specimens,
} from "./shared.js";

const check = { attributes: { "data-switch-check": "" }, tag: "span" };

const stackedSettings = (): string => {
  const settings = [backupSetting, alertsSetting]
    .map(({ id, label, support }) => {
      const disabled = id === alertsSetting.id;
      const control = renderSwitch({
        attributes: { "aria-describedby": `${id}-support`, id },
        disabled,
        icons: disabled ? "both" : undefined,
        selectedIcon: [check],
        unselectedIcon: ["×"],
      });
      return `<div><label for="${id}">${label}</label><div id="${id}-support">${support}</div>${control}</div>`;
    })
    .join("");
  return `<section data-switch-settings aria-label="Data settings">${settings}</section>`;
};

const web = (stacked: boolean, enter: boolean): string => {
  const switches = specimens
    .map(({ id, label, ...specimen }) =>
      renderSwitch({
        ...specimen,
        attributes: { "aria-label": label },
        name: id,
        selectedIcon: [check],
        unselectedIcon: ["×"],
      })
    )
    .join("");
  const rows = densities
    .map(
      (density) =>
        `<section data-ui-m3e-density="${density}">${switches}</section>`
    )
    .join("");
  const optionalIcons = [
    renderSwitch({
      attributes: { "aria-label": "Only unselected icon" },
      icons: "both",
      unselectedIcon: ["×"],
    }),
    renderSwitch({
      attributes: { "aria-label": "Only selected icon" },
      icons: "both",
      selectedIcon: [check],
    }),
  ].join("");
  return [
    `<form id="${formId}">${rows}<button type="submit">Save settings</button><button type="reset">Reset settings</button></form>`,
    `<section aria-label="Optional icons">${optionalIcons}</section>`,
    `<output id="switch-result"></output>`,
    enter
      ? `<form id="switch-enter-form">${renderSwitch({ attributes: { "aria-label": "Enter cancellation" }, name: "enter-choice" })}<button type="submit">Submit Enter form</button><button type="reset">Reset Enter form</button></form>`
      : "",
    stacked ? stackedSettings() : "",
  ].join("");
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/switch/${name}`);
  if (framework === undefined) {
    return undefined;
  }
  const stacked = params.get("layout") === "stacked";
  const enter = params.get("diagnostic") === "enter";
  const content = {
    react: () => renderToString(createElement(Fixture, { enter, stacked })),
    svelte: () => render(SvelteFixture, { props: { enter, stacked } }).body,
    web: () => web(stacked, enter),
  };
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  return `<!doctype html>
<html lang="en" dir="${direction}" data-ui-m3e-scheme="light" data-ui-m3e-motion="auto">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Switch conformance</title>
    <link rel="stylesheet" href="/cases/switch/fixture.css">
  </head>
  <body>
    <main data-switch-fixture="${framework}"${stacked ? " data-switch-stacked" : ""}${enter ? " data-switch-enter" : ""}>${content[framework]()}</main>
    <script type="module" src="/cases/switch/client.ts"></script>
  </body>
</html>`;
};
