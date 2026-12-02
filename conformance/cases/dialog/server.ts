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

import { renderDialog } from "../../../packages/web/src/dialog/server.js";
import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { DialogFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";
import { parts, triggerLabel } from "./shared.js";

const renderers: Record<
  Framework,
  (
    defaultOpen: boolean,
    omitBody: boolean,
    multipleBodies: boolean,
    omitHeadline: boolean,
    multipleHeadlines: boolean,
    directBody: boolean
  ) => string
> = {
  react: (
    defaultOpen,
    omitBody,
    multipleBodies,
    omitHeadline,
    multipleHeadlines
  ) =>
    renderToString(
      createElement(DialogFixture, {
        defaultOpen,
        omitBody,
        multipleBodies,
        omitHeadline,
        multipleHeadlines,
      })
    ),
  svelte: (
    defaultOpen,
    omitBody,
    multipleBodies,
    omitHeadline,
    multipleHeadlines,
    directBody
  ) =>
    render(SvelteFixture, {
      props: {
        defaultOpen,
        omitBody,
        multipleBodies,
        omitHeadline,
        multipleHeadlines,
        directBody,
      },
    }).body,
  web: (
    defaultOpen,
    omitBody,
    multipleBodies,
    omitHeadline,
    multipleHeadlines
  ) =>
    renderDialog({
      id: "dialog-fixture",
      defaultOpen,
      trigger: triggerLabel,
      parts: parts.flatMap((part) => {
        if (part.part === "headline" && omitHeadline) {
          return [];
        }
        if (part.part === "headline" && multipleHeadlines) {
          return [
            part,
            { part: "headline" as const, text: "Additional heading" },
          ];
        }
        if (part.part === "body" && omitBody) {
          return [];
        }
        if (part.part === "body" && multipleBodies) {
          return [part, { part: "body" as const, text: "Additional context." }];
        }
        return [part];
      }),
    }),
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
  const open = params.get("open") === "true";
  const omitBody = params.get("body") === "false";
  const multipleBodies = params.get("body") === "multiple";
  const omitHeadline = params.get("headline") === "false";
  const multipleHeadlines = params.get("headline") === "multiple";
  const directBody = params.get("direct-body") === "true";

  return `<!doctype html>
    <html lang="en" dir="${direction}" data-ui-m3e-scheme="auto">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Dialog</title>
        <link rel="stylesheet" href="/cases/dialog/fixture.css">
      </head>
      <body data-case="${variant}">
        <main data-dialog-fixture="${framework}" data-default-open="${open}" data-omit-body="${omitBody}" data-multiple-bodies="${multipleBodies}" data-omit-headline="${omitHeadline}" data-multiple-headlines="${multipleHeadlines}" data-direct-body="${directBody}">${renderers[framework](open, omitBody, multipleBodies, omitHeadline, multipleHeadlines, directBody)}</main>
        <button type="button" id="outside">Outside control</button>
        <script type="module" src="/cases/dialog/client.ts"></script>
      </body>
    </html>`;
};
