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

/// <reference types="vite/client" />
/* oxlint-disable no-await-in-loop, promise/avoid-new */

import { regionDensityLevels } from "@ui-m3e-sdk/core/settings";
import {
  captureHostStyle,
  captureParity,
  checkAccessibility,
  checkForcedColors,
  checkHostStyleIsolation,
  checkParity,
  checkReducedMotion,
  checkRtl,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ParitySnapshot } from "@ui-m3e-sdk/testing";

import baseCss from "../../../packages/core/css/base.css?url";
import dialogCss from "../../../packages/core/css/components/dialog.css?url";
import loadingCss from "../../../packages/core/css/components/loading-indicator.css?url";
import menuCss from "../../../packages/core/css/components/menu.css?url";
import navigationCss from "../../../packages/core/css/components/navigation.css?url";

const componentStyles = {
  navigation: navigationCss,
  menu: menuCss,
  dialog: dialogCss,
  "loading-indicator": loadingCss,
};

const element = (selector: string): HTMLElement => {
  const target = document.querySelector(selector);
  if (!(target instanceof HTMLElement)) {
    throw new TypeError(`Missing fixture element "${selector}".`);
  }
  return target;
};

const accessibility = async (selector: string) =>
  await checkAccessibility(element(selector));

const overlayIds =
  /^(?:(?:ui-sdk-)?(?:s\d+|_R_[0-9a-z]+_|menu-fixture|dialog-fixture)-(?:trigger|content|title|headline-\d+|description(?:-\d+)?|item-(?:_R_[0-9a-z]+_|[a-z][0-9a-z-]*)))$/u;

interface WebHost {
  readonly nativeTag: string;
  readonly transport?: readonly string[];
}

const menuItemHost: WebHost = {
  nativeTag: "div",
  transport: ["label", "value", "disabled"],
};
// Web tags carry constructor inputs alongside the shared Parts and state.
const webHosts = new Map<string, WebHost>([
  [
    "ui-dialog",
    {
      nativeTag: "div",
      transport: ["id", "modal", "default-open", "close-on-outside-press"],
    },
  ],
  ["ui-dialog-content", { nativeTag: "div", transport: ["keep-mounted"] }],
  ["ui-dialog-backdrop", { nativeTag: "div" }],
  ["ui-menu", { nativeTag: "div", transport: ["id", "role", "default-open"] }],
  ["ui-menu-content", { nativeTag: "div", transport: ["keep-mounted"] }],
  ["ui-menu-item", menuItemHost],
  [
    "ui-menu-checkbox-item",
    { nativeTag: "div", transport: ["default-checked", "label", "value"] },
  ],
  [
    "ui-menu-radio-group",
    { nativeTag: "div", transport: ["default-value", "name"] },
  ],
  ["ui-menu-radio-item", menuItemHost],
  ["ui-menu-separator", { nativeTag: "div" }],
  [
    "ui-m3e-loading-indicator",
    { nativeTag: "div", transport: ["contained", "label", "value"] },
  ],
  ["ui-m3e-loading-indicator-shape", { nativeTag: "span" }],
]);

const publicPart = (part: ParitySnapshot["parts"][number]) => {
  const attributes = new Map(part.attributes);
  if (
    part.tag === "ui-dialog-title" &&
    attributes.get("role") === "heading" &&
    attributes.get("aria-level") === "2"
  ) {
    return {
      attributes: part.attributes.filter(
        ([name]) => name !== "role" && name !== "aria-level"
      ),
      tag: "h2",
    };
  }
  if (
    part.tag === "ui-dialog-description" &&
    attributes.get("role") === "paragraph"
  ) {
    return {
      attributes: part.attributes.filter(([name]) => name !== "role"),
      tag: "p",
    };
  }
  const host = webHosts.get(part.tag);
  return host === undefined
    ? part
    : {
        attributes: part.attributes.filter(
          ([name]) => host.transport?.includes(name) !== true
        ),
        tag: host.nativeTag,
      };
};

const snapshot = (
  name: string,
  selector: string,
  tree: string
): ParitySnapshot => {
  const fixture = element(selector);
  const projection = fixture.cloneNode(true);
  if (!(projection instanceof HTMLElement)) {
    throw new TypeError("Expected a fixture element.");
  }
  // Modal inertness on a transparent trigger wrapper also applies to its button.
  const inertTrigger = projection.querySelector(
    '[data-ui-m3e="dialog-trigger-wrapper"][data-ui-m3e-wrapper][inert] [data-ui-m3e="dialog-trigger"]'
  );
  inertTrigger?.setAttribute("inert", "");
  const surfaced = captureParity(name, projection, tree, {
    isGeneratedId: (id) => overlayIds.test(id),
  });
  return { ...surfaced, parts: surfaced.parts.map(publicPart) };
};

const parity = (snapshots: readonly ParitySnapshot[]) => checkParity(snapshots);

const isolation = async (
  family: keyof typeof componentStyles,
  selector: string
) => {
  const frame = document.createElement("iframe");
  frame.style.cssText =
    "position: fixed; inset: auto auto 0 0; visibility: hidden";
  document.body.append(frame);
  try {
    const doc = frame.contentDocument;
    if (doc === null) {
      throw new Error("Host isolation requires a same-origin frame.");
    }
    const host = doc.createElement("section");
    host.innerHTML =
      '<button style="border: 2px solid blue">Host button</button><span>Host text</span><input value="Host input"><nav>Host navigation</nav>';
    doc.body.append(host);
    const unrelated = [...host.children];
    const before = unrelated.map((item) => captureHostStyle(item));
    doc.body.append(element(selector).cloneNode(true));

    for (const path of [baseCss, componentStyles[family]]) {
      const style = doc.createElement("link");
      style.rel = "stylesheet";
      style.href = new URL(path, import.meta.url).href;
      await new Promise<void>((resolve, reject) => {
        style.addEventListener(
          "load",
          () => {
            resolve();
          },
          { once: true }
        );
        style.addEventListener(
          "error",
          () => {
            reject(new Error(`Could not load "${path}".`));
          },
          { once: true }
        );
        doc.head.append(style);
      });
    }
    return checkHostStyleIsolation(
      unrelated.map((item, index) => ({
        name: item.localName,
        before: before[index] ?? [],
        after: captureHostStyle(
          item,
          before[index]?.map(({ property }) => property)
        ),
      }))
    );
  } finally {
    frame.remove();
  }
};

const touch = (selector: string, count: number) => {
  const controls = [...document.querySelectorAll(selector)];
  if (controls.length !== count) {
    throw new Error(
      `Expected ${count} controls for "${selector}", got ${controls.length}.`
    );
  }
  const targets = controls.map((control) => ({
    control,
    name: control.textContent?.trim() || selector,
  }));
  return regionDensityLevels.map((density) => {
    document.documentElement.dataset.uiM3eDensity = density;
    return { density, gate: checkTouchTargets(targets) };
  });
};

const rtl = (pairs: readonly (readonly [string, string])[]) =>
  checkRtl(
    pairs.map(([start, end]) => ({ start: element(start), end: element(end) }))
  );

interface SystemColorExpectation {
  readonly selector: string;
  readonly property: string;
  readonly value: string;
}

const forcedColors = (controls: readonly SystemColorExpectation[]) =>
  checkForcedColors(
    controls.map(({ selector, property, value }) => ({
      control: element(selector),
      name: selector,
      systemColors: [{ property, value }],
    }))
  );

const reducedAction = async (
  root: string,
  control: string,
  feedback: string,
  attribute: string,
  value: string
) =>
  await checkReducedMotion({
    root: element(root),
    activate: async () => {
      element(control).click();
      for (let frame = 0; frame < 12; frame += 1) {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
        if (element(feedback).getAttribute(attribute) === value) {
          break;
        }
      }
    },
    hasFeedback: () => element(feedback).getAttribute(attribute) === value,
    maximumFadeMs: 250,
  });

const familyReleaseGates = {
  accessibility,
  forcedColors,
  isolation,
  parity,
  reducedAction,
  rtl,
  snapshot,
  touch,
};

declare global {
  interface Window {
    familyReleaseGates: typeof familyReleaseGates;
  }
}

window.familyReleaseGates = familyReleaseGates;
