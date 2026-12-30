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

import { renderTextField } from "../../../packages/web/src/text-field/server.js";
import {
  authoredDescription,
  currencyField,
  disabledAffixField,
  fixedAreas,
  frameworkFixtureFields,
  longFields,
  stateMatrix,
} from "./fields.js";
import { TextFields } from "./fixture.js";
import SvelteTextFields from "./fixture.svelte";

const webTextFields = (ssrStates: boolean, locale?: string): string =>
  frameworkFixtureFields(ssrStates)
    .filter((field) => field.id !== "native-validation")
    .map((field) =>
      renderTextField({
        ...field,
        locale,
        leadingIcon: [
          { attributes: { "data-ui-m3e-symbol": "person" }, tag: "span" },
        ],
        trailingIcon: [
          { attributes: { "data-ui-m3e-symbol": "info" }, tag: "span" },
        ],
      })
    )
    .join("");

const webExpressiveFields = (): string =>
  [
    ...stateMatrix.map((field) =>
      renderTextField({
        ...field,
        trailingAdornment:
          "invalid" in field
            ? [
                {
                  attributes: {
                    "aria-label": "Error",
                    "data-ui-m3e-symbol": "error",
                    role: "img",
                  },
                  tag: "span",
                },
              ]
            : undefined,
      })
    ),
    ...fixedAreas.map(renderTextField),
    renderTextField({
      ...currencyField,
      trailingAdornment: [
        {
          attributes: {
            "aria-label": "Clear amount",
            "data-clear-amount": "",
            type: "button",
          },
          children: [
            { attributes: { "data-ui-m3e-symbol": "cancel" }, tag: "span" },
          ],
          tag: "button",
        },
      ],
    }),
    renderTextField(disabledAffixField),
    ...longFields.map((field, position) =>
      renderTextField({
        ...field,
        leadingIcon:
          position === 0
            ? [{ attributes: { "data-ui-m3e-symbol": "person" }, tag: "span" }]
            : undefined,
        trailingIcon:
          position === 1
            ? [{ attributes: { "data-ui-m3e-symbol": "info" }, tag: "span" }]
            : undefined,
      })
    ),
  ].join("");

const hostAttributeProbe = (): string =>
  renderTextField({
    id: "host-attribute-field",
    label: "Account",
    variant: "outlined",
    disabled: true,
    required: true,
    name: "account",
  });

const applyHostAttributeProbe = (
  framework: string,
  probe: string | null,
  markup: string
): string =>
  framework === "web" && probe === "host-attributes"
    ? hostAttributeProbe()
    : markup;

export const renderFixture = (
  path: string,
  params: URLSearchParams
): string | undefined => {
  const framework = path.split("/").at(3);
  if (framework === undefined) {
    return undefined;
  }
  const ssrStates = params.get("probe") === "ssr-states";
  const expressive = params.get("probe") === "expressive";
  const locale = params.get("probe") === "server-locale" ? "ar-EG" : undefined;
  let markup: string;
  switch (framework) {
    case "react": {
      markup = renderToString(
        createElement(TextFields, { expressive, locale, ssrStates })
      );
      break;
    }
    case "svelte": {
      markup = render(SvelteTextFields, {
        props: { expressive, locale, ssrStates },
      }).body;
      break;
    }
    case "web": {
      markup = expressive
        ? webExpressiveFields()
        : webTextFields(ssrStates, locale);
      break;
    }
    default: {
      return undefined;
    }
  }

  const probe = params.get("probe");
  if (probe === "bare" && framework === "web") {
    markup =
      '<ui-m3e-text-field label="Bare field" value="attribute" show-character-count maxlength="20"></ui-m3e-text-field>';
  } else if (probe === "states" && framework === "web") {
    markup = [
      renderTextField({
        id: "disabled-field",
        label: "Disabled field",
        disabled: true,
        defaultValue: "disabled",
      }),
      renderTextField({
        id: "readonly-field",
        label: "Readonly field",
        readOnly: true,
        defaultValue: "readonly",
      }),
      renderTextField({
        id: "invalid-field",
        label: "Invalid field",
        invalid: true,
        errorText: "Invalid value",
      }),
    ].join("");
  }
  markup = applyHostAttributeProbe(framework, probe, markup);

  const density =
    ["0", "-1", "-2", "-3"].find((level) => level === params.get("density")) ??
    "0";
  return fixturePage({
    density,
    expressive,
    framework,
    locale,
    markup,
    params,
    probe,
    ssrStates,
  });
};

interface FixturePage {
  readonly density: string;
  readonly expressive: boolean;
  readonly framework: string;
  readonly locale?: string;
  readonly markup: string;
  readonly params: URLSearchParams;
  readonly probe: string | null;
  readonly ssrStates: boolean;
}

const fixturePage = ({
  density,
  expressive,
  framework,
  locale,
  markup,
  params,
  probe,
  ssrStates,
}: FixturePage): string => {
  const dir = params.get("dir") === "rtl" ? "rtl" : "ltr";
  const scheme = params.get("scheme") === "dark" ? "dark" : "light";

  return `<!doctype html>
<html lang="en" dir="${dir}" data-ui-m3e-scheme="${scheme}" data-ui-m3e-motion="auto" data-ui-m3e-density="${density}"${params.get("font") === "device" ? " data-device-fonts" : ""}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Text Field conformance</title>
  <link rel="stylesheet" href="/cases/text-field/fixture.css">
</head>
<body>
  <main>
    <form aria-label="Profile">
      <div id="fields" data-framework="${framework}"${ssrStates ? " data-ssr-states" : ""}${expressive ? " data-expressive" : ""}${locale === undefined ? "" : ` data-locale="${locale}"`}>${markup}</div>${
        ssrStates
          ? `
      <p id="${authoredDescription.id}">${authoredDescription.text}</p>`
          : ""
      }
      <button type="submit">Save profile</button>
      <button type="reset">Reset profile</button>
    </form>
  </main>
  ${framework === "web" && (probe === "bare" || probe === "upgrade") ? '<script>document.querySelector("ui-m3e-text-field").value = "before upgrade";</script>' : ""}
  <script type="module" src="/cases/text-field/client.ts"></script>
</body>
</html>`;
};
