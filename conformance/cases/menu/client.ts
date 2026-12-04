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

import { checkServerEquivalence } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import "@ui-sdk/web/combobox";
import type { UiMenuElement } from "@ui-sdk/web/menu";

import { hydrateReactFixture } from "./react-client.js";
import { fixtureEntries, items } from "./shared.js";
import type { FixtureOptions } from "./shared.js";
import { hydrateSvelteFixture } from "./svelte-client.js";

interface FixtureBridge {
  readonly agent: ReturnType<typeof createAgent>;
  readonly approve: (approved: boolean) => void;
  readonly refuseChange: (refused: boolean) => void;
  readonly keepsNodes: () => boolean;
  readonly equivalence: () => ReturnType<typeof checkServerEquivalence>;
}

declare global {
  interface Window {
    menuFixture: FixtureBridge;
  }
}

const target = document.querySelector<HTMLElement>("[data-menu-fixture]");
if (target === null) {
  throw new Error("Missing Menu fixture.");
}

const original = [...target.querySelectorAll('[data-ui-m3e^="menu-"]')];
const initialContent = target.querySelector<HTMLElement>(
  '[data-ui-m3e="menu-content"]'
);
const bounds = (element: HTMLElement): readonly number[] => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x, y, width, height];
};
const initialBounds =
  initialContent === null ? undefined : bounds(initialContent);
const initialStyle = initialContent?.getAttribute("style");
const serverMarkup = target.innerHTML;
let approved = false;
let refuseChange = false;
const agent = createAgent({
  allow: (step) => step.confirm === undefined || approved,
});

const options: FixtureOptions = {
  defaultOpen:
    target.dataset.controlled === "true"
      ? undefined
      : target.dataset.defaultOpen === "true",
  open:
    target.dataset.controlled === "true"
      ? target.dataset.defaultOpen === "true"
      : undefined,
  controlled: target.dataset.controlled === "true",
  items: fixtureEntries[target.dataset.menuCase ?? "default"] ?? items,
  invoker: target.dataset.invoker === "context" ? "context" : "button",
  variant: target.dataset.palette === "vibrant" ? "vibrant" : "standard",
  motion: target.dataset.motion === "instant" ? "instant" : "animated",
  onOpenChange: (open, details) => {
    target.dataset.open = String(open);
    target.dataset.source = details.source;
    target.dataset.reason = details.reason;

    if (refuseChange) {
      details.cancel();
    }
  },
  onAction: (value) => {
    target.dataset.action = value;
  },
  onCheckedChange: (checked, details) => {
    target.dataset.checked = String(checked);
    target.dataset.checkedSource = details.source;
  },
  onValueChange: (value) => {
    target.dataset.value = value;
  },
};

if (target.dataset.menuFixture === "react") {
  await hydrateReactFixture(target, options);
} else if (target.dataset.menuFixture === "web") {
  const element = target.querySelector<UiMenuElement>("ui-menu");
  if (element === null) {
    throw new Error("Missing Web Menu element.");
  }
  element.addEventListener("openchange", (event) => {
    const { detail } = event;
    target.dataset.open = String(detail.value);
    target.dataset.source = detail.source;
    target.dataset.reason = detail.reason;

    if (refuseChange) {
      event.preventDefault();
    }
  });
  element.addEventListener("action", ({ detail }) => {
    target.dataset.action = detail.value;
  });
  element.addEventListener(
    "checkedchange",
    (event) => {
      const detail: unknown = event.detail;
      if (
        typeof detail === "object" &&
        detail !== null &&
        "value" in detail &&
        typeof detail.value === "boolean"
      ) {
        target.dataset.checked = String(detail.value);
      }
    },
    { capture: true }
  );
  element.addEventListener(
    "valuechange",
    ({ detail }) => {
      target.dataset.value = detail.value;
    },
    { capture: true }
  );
  await import("../../../packages/web/src/menu/index.js");
  if (options.controlled === true) {
    window.addEventListener("menu-fixture-controlled-open", (event) => {
      if (event instanceof CustomEvent && typeof event.detail === "boolean") {
        element.open = event.detail;
      }
    });
  }
} else {
  await hydrateSvelteFixture(target, options);
}

const normalize = (root: ParentNode): void => {
  const content = root.querySelector('[data-ui-m3e="menu-content"]');
  const trigger = root.querySelector('[data-ui-m3e="menu-trigger"]');
  if (
    content !== null &&
    trigger !== null &&
    content.getAttribute("aria-labelledby") === trigger.id &&
    content.getAttribute("aria-label") === trigger.textContent?.trim()
  ) {
    content.removeAttribute("aria-labelledby");
  }
};

const server = document.createElement("template");
server.innerHTML = serverMarkup;

const equivalence = () => {
  const live = target.cloneNode(true);
  if (!(live instanceof HTMLElement)) {
    throw new TypeError("Expected a fixture element.");
  }
  const content = target.querySelector<HTMLElement>(
    '[data-ui-m3e="menu-content"]'
  );
  const liveContent = live.querySelector<HTMLElement>(
    '[data-ui-m3e="menu-content"]'
  );
  const positioningProperties = new Set([
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
    "--available-height",
    "--available-width",
    "--anchor-width",
    "--anchor-height",
    "--transform-origin",
    "--arrow-offset",
  ]);
  if (
    content !== null &&
    liveContent !== null &&
    initialStyle === null &&
    initialBounds !== undefined &&
    JSON.stringify(bounds(content)) === JSON.stringify(initialBounds) &&
    content.dataset.side === "bottom" &&
    content.dataset.align === "start" &&
    content.getAttribute("popover") === "manual" &&
    content.style.position === "fixed" &&
    [...content.style].every((property) => positioningProperties.has(property))
  ) {
    delete liveContent.dataset.side;
    delete liveContent.dataset.align;
    liveContent.removeAttribute("popover");
    liveContent.removeAttribute("style");
  }
  normalize(server.content);
  normalize(live);
  return checkServerEquivalence(server.innerHTML, live);
};

window.menuFixture = {
  agent,
  approve: (value) => {
    approved = value;
  },
  refuseChange: (value) => {
    refuseChange = value;
  },
  keepsNodes: () => original.every((element) => element.isConnected),
  equivalence,
};
target.dataset.ready = "";
