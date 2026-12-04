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

import { baselineTheme } from "@ui-m3e-sdk/core/theme";
import {
  captureHostStyle,
  checkAgentOperability,
  checkForcedColors,
  checkHostStyleIsolation,
  checkReducedMotion,
  checkRtl,
  checkThemeContrast,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";

import baseCss from "../../../packages/core/css/base.css?url";
import cardCss from "../../../packages/core/css/components/card.css?url";
import switchCss from "../../../packages/core/css/components/switch.css?url";
import textFieldCss from "../../../packages/core/css/components/text-field.css?url";

type FamilyName = "text-field" | "switch" | "card";

const familyCss = {
  card: cardCss,
  switch: switchCss,
  "text-field": textFieldCss,
};

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const part = (
  selector: string,
  root: Document | Element = document
): Element => {
  const element = root.querySelector(selector);
  if (element === null) {
    throw new Error(`Missing fixture element ${selector}.`);
  }
  return element;
};

const loadStylesheet = async (doc: Document, href: string): Promise<void> => {
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL(href, import.meta.url).href;
  // Resolve only after the stylesheet and its imports are applied.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    link.addEventListener(
      "load",
      () => {
        resolve();
      },
      { once: true }
    );
    link.addEventListener(
      "error",
      () => {
        reject(new Error(`Could not load ${href}.`));
      },
      { once: true }
    );
    doc.head.append(link);
  });
};

export const hostIsolation = async (
  family: FamilyName
): Promise<ReleaseGateResult> => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  try {
    const doc = frame.contentDocument;
    if (doc === null) {
      throw new Error("Missing host-style fixture document.");
    }
    const host = doc.createElement("div");
    host.innerHTML =
      '<button>Host button</button><span>Host text</span><input value="Host input"><label>Host label</label><article>Host article</article>';
    doc.body.append(host);
    const controls = [...host.children].map((element) => ({
      before: captureHostStyle(element),
      element,
    }));
    const wrapper =
      family === "text-field" ? "text-field-web-wrapper" : `${family}-wrapper`;
    const candidate =
      document.querySelector(marker(wrapper)) ?? part(marker(family));
    host.append(candidate.cloneNode(true));
    await Promise.all([
      loadStylesheet(doc, baseCss),
      loadStylesheet(doc, familyCss[family]),
    ]);
    return checkHostStyleIsolation(
      controls.map(({ before, element }) => ({
        after: captureHostStyle(
          element,
          before.map(({ property }) => property)
        ),
        before,
        name: element.localName,
      }))
    );
  } finally {
    frame.remove();
  }
};

export const themeContrast = (): ReleaseGateResult =>
  checkThemeContrast(baselineTheme);

export const touchTargets = (family: FamilyName): ReleaseGateResult => {
  const selector = {
    card: `${marker("card")}[data-clickable="true"]:enabled`,
    switch: `${marker("switch")}:enabled`,
    "text-field": marker("text-field-input"),
  }[family];
  return checkTouchTargets(
    [...document.querySelectorAll(selector)].map((control) => ({
      control,
      name: [
        control.closest<HTMLElement>("[data-ui-m3e-density]")?.dataset
          .uiM3eDensity ?? "0",
        control.getAttribute("aria-label") ?? (control.id || family),
      ].join(" "),
    }))
  );
};

export const textFieldRtl = (): ReleaseGateResult =>
  checkRtl(
    [...document.querySelectorAll(marker("text-field"))].flatMap((field) => [
      {
        start: part(marker("text-field-leading-icon"), field),
        end: part(marker("text-field-trailing-icon"), field),
      },
      {
        start: part(marker("text-field-supporting-text"), field),
        end: part(marker("text-field-count"), field),
      },
    ])
  );

export const cardInlineAlignment = (): readonly {
  direction: string;
  left: number;
  right: number;
}[] =>
  [...document.querySelectorAll(`${marker("card")}:not([hidden])`)].flatMap(
    (card) => {
      const targets = [...card.querySelectorAll("span, summary, details + a")];
      if (targets.length === 0) {
        throw new Error("Missing visible Card fixture content.");
      }
      const bounds = card.getBoundingClientRect();
      return targets.map((target) => {
        const range = document.createRange();
        range.selectNodeContents(target);
        const content = range.getBoundingClientRect();
        if (content.width === 0 || content.height === 0) {
          throw new Error("Card fixture content is not visible.");
        }
        return {
          direction: getComputedStyle(card).direction,
          left: Math.round(content.left - bounds.left),
          right: Math.round(bounds.right - content.right),
        };
      });
    }
  );

export const forcedColors = (family: FamilyName): ReleaseGateResult => {
  switch (family) {
    case "text-field": {
      return checkForcedColors([
        {
          control: part(marker("text-field-outline")),
          name: "Outlined Text Field edge",
          systemColors: [
            { property: "border-inline-start-color", value: "CanvasText" },
          ],
        },
        {
          control: part(marker("text-field-input")),
          name: "Filled Text Field focus indicator",
          systemColors: [{ property: "outline-color", value: "Highlight" }],
        },
      ]);
    }
    case "switch": {
      return checkForcedColors(
        [
          {
            selector: ":enabled:not([data-checked])",
            name: "Off Switch",
            track: "ButtonFace",
            thumb: "ButtonText",
          },
          {
            selector: ":enabled[data-checked]",
            name: "On Switch",
            track: "Highlight",
            thumb: "HighlightText",
          },
          {
            selector: ":disabled",
            name: "Disabled Switch",
            track: "Canvas",
            thumb: "GrayText",
          },
        ].flatMap(({ selector, name, track, thumb }) => {
          const control = part(`${marker("switch")}${selector}`);
          return [
            {
              control: part(marker("switch-track"), control),
              name: `${name} track`,
              systemColors: [{ property: "background-color", value: track }],
            },
            {
              control: part(marker("switch-thumb"), control),
              name: `${name} thumb`,
              systemColors: [{ property: "background-color", value: thumb }],
            },
          ];
        })
      );
    }
    case "card": {
      return checkForcedColors([
        {
          control: part(
            `${marker("card")}[data-variant="outlined"]:not(button)`
          ),
          name: "Outlined Card edge",
          systemColors: [
            { property: "border-inline-start-color", value: "CanvasText" },
          ],
        },
        {
          control: part(`${marker("card")}:disabled`),
          name: "Disabled Card",
          systemColors: [{ property: "color", value: "GrayText" }],
        },
        {
          control: part(`${marker("card")}[data-clickable="true"]:enabled`),
          name: "Clickable Card focus indicator",
          systemColors: [{ property: "outline-color", value: "Highlight" }],
        },
      ]);
    }
    default: {
      throw new Error("Unknown family.");
    }
  }
};

export const textFieldReducedMotion = async (
  input: HTMLElement
): Promise<ReleaseGateResult> => {
  const root = input.closest(marker("text-field"));
  if (root === null) {
    throw new Error("Missing Text Field root.");
  }
  const label = part(marker("text-field-label"), root);
  const initialHeight = label.getBoundingClientRect().height;
  return await checkReducedMotion({
    root,
    activate: () => {
      input.focus();
    },
    hasFeedback: () =>
      input === document.activeElement &&
      label.getBoundingClientRect().height < initialHeight,
    maximumFadeMs: 250,
  });
};

export const textFieldAgent = async (): Promise<
  readonly ReleaseGateResult[]
> => {
  const bridge = createAgent();
  const checkInput = async (
    id: string,
    label: string,
    before: string,
    after: string
  ): Promise<ReleaseGateResult> => {
    const input = part(`#${id}`);
    if (!(input instanceof HTMLInputElement)) {
      throw new TypeError(`Expected a native input for ${label}.`);
    }
    return await checkAgentOperability({
      action: "setValue",
      args: [after],
      before,
      after,
      bridge,
      label,
      observe: () => input.value,
      state: { key: "value", value: before },
    });
  };
  return [
    await checkInput("profile-display-name", "Display name", "Ada", "Renée"),
    await checkInput(
      "profile-email",
      "Email address",
      "reader@example.test",
      "r@example.test"
    ),
  ];
};
