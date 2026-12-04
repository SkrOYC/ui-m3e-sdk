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

import {
  dialogMarkup,
  renderDialog,
} from "../../../packages/web/src/dialog/server.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { DialogFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import {
  alertBody,
  alertHeadline,
  alertTrigger,
  dialogExample,
  discardActions,
  discardBody,
  discardHeadline,
  discardTrigger,
  editorFields,
  editorHeadline,
  editorTrigger,
  joinLabel,
  leaveLabel,
  parts,
  scrollChoices,
  scrollHeadline,
  scrollTrigger,
  triggerLabel,
} from "./shared.js";
import type { FixtureOptions } from "./shared.js";

const renderers: Record<Framework, (options: FixtureOptions) => string> = {
  react: (options) => renderToString(createElement(DialogFixture, options)),
  svelte: (props) => render(SvelteFixture, { props }).body,
  web: ({
    example,
    open,
    defaultOpen,
    omitBody,
    multipleBodies,
    omitHeadline,
    multipleHeadlines,
  }) => {
    if (example === "scroll-alert") {
      return renderDialog({
        id: "dialog-fixture",
        defaultOpen,
        open,
        form: "alert",
        trigger: alertTrigger,
        parts: [
          { part: "headline", text: alertHeadline },
          { part: "scroll-body", children: [alertBody] },
          { part: "actions", actions: [{ label: "Cancel", value: "cancel" }] },
        ],
      });
    }
    if (example === "acknowledge") {
      return renderDialog({
        id: "dialog-fixture",
        defaultOpen,
        form: "alert",
        trigger: alertTrigger,
        parts: [
          { part: "headline", text: alertHeadline },
          { part: "body", text: alertBody },
          {
            part: "actions",
            actions: [{ label: "OK", value: "acknowledged" }],
          },
        ],
      });
    }
    if (example === "scroll") {
      return renderDialog({
        id: "dialog-fixture",
        defaultOpen,
        trigger: scrollTrigger,
        parts: [
          { part: "hero-icon", text: "✦" },
          { part: "headline", text: scrollHeadline },
          { part: "divider" },
          {
            part: "scroll-body",
            children: scrollChoices.map((choice) => ({
              tag: "label",
              attributes: { class: "dialog-choice" },
              children: [
                {
                  tag: "input",
                  attributes: {
                    type: "radio",
                    name: "network",
                    value: choice,
                    checked: choice === scrollChoices[0] ? "" : undefined,
                  },
                },
                choice,
              ],
            })),
          },
          {
            part: "stacked-actions",
            actions: [
              { label: joinLabel, value: "join" },
              { label: leaveLabel, value: "leave" },
            ],
          },
        ],
      });
    }
    if (example === "editor") {
      return renderDialog({
        id: "dialog-fixture",
        defaultOpen,
        form: "adaptive",
        trigger: editorTrigger,
        parts: [
          {
            part: "header",
            text: editorHeadline,
            start: dialogMarkup({
              id: "dialog-discard",
              form: "alert",
              trigger: "×",
              triggerLabel: discardTrigger,
              parts: [
                { part: "headline", text: discardHeadline },
                { part: "body", text: discardBody },
                { part: "actions", actions: discardActions },
              ],
            }),
            end: { label: "Save", value: "save" },
          },
          { part: "divider" },
          {
            part: "scroll-body",
            children: [
              {
                tag: "form",
                attributes: { "data-dialog-draft": "" },
                children: editorFields.map((field) => ({
                  tag: "label",
                  attributes: { class: "dialog-field" },
                  children: [
                    field,
                    { tag: "input", attributes: { type: "text" } },
                  ],
                })),
              },
            ],
          },
        ],
      });
    }
    return renderDialog({
      id: "dialog-fixture",
      defaultOpen,
      trigger: triggerLabel,
      parts: parts.flatMap((part) => {
        if (part.part === "headline" && omitHeadline === true) {
          return [];
        }
        if (part.part === "headline" && multipleHeadlines === true) {
          return [
            part,
            { part: "headline" as const, text: "Additional heading" },
          ];
        }
        if (part.part === "body" && omitBody === true) {
          return [];
        }
        if (part.part === "body" && multipleBodies === true) {
          return [part, { part: "body" as const, text: "Additional context." }];
        }
        return [part];
      }),
    });
  },
};

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = frameworks.find((name) => path === `/cases/dialog/${name}`);
  if (framework === undefined) {
    return undefined;
  }
  const direction = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const variant = params.get("case") === "edge" ? "edge" : "default";
  const example = dialogExample(params.get("case") ?? undefined);
  const placement = params.get("placement") === "end" ? "end" : "center";
  const zoom = params.get("text") === "large" ? "large" : "default";
  const open = params.get("open") === "true";
  const controlled = params.get("controlled") === "true";
  const omitBody = params.get("body") === "false";
  const multipleBodies = params.get("body") === "multiple";
  const omitHeadline = params.get("headline") === "false";
  const multipleHeadlines = params.get("headline") === "multiple";
  const directBody = params.get("direct-body") === "true";

  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto" data-text="${zoom}">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Dialog</title>
        <link rel="stylesheet" href="/cases/dialog/fixture.css">
      </head>
      <body data-case="${variant}" data-example="${example}" data-placement="${placement}">
        <main data-dialog-fixture="${framework}" data-example="${example}" data-default-open="${open}" data-controlled="${controlled}" data-omit-body="${omitBody}" data-multiple-bodies="${multipleBodies}" data-omit-headline="${omitHeadline}" data-multiple-headlines="${multipleHeadlines}" data-direct-body="${directBody}">${renderers[framework]({ example, defaultOpen: controlled ? undefined : open, open: controlled ? open : undefined, controlled, omitBody, multipleBodies, omitHeadline, multipleHeadlines, directBody })}</main>
        <button type="button" id="outside">Outside control</button>
        <script type="module" src="/cases/dialog/client.ts"></script>
      </body>
    </html>`;
};
