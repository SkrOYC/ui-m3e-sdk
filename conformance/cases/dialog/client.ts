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
import type { UiAlertDialogElement } from "@ui-sdk/web/alert-dialog";
import type { DialogEvents, UiDialogElement } from "@ui-sdk/web/dialog";

import { hydrateReactFixture } from "./react-client.js";
import { dialogExample, resetEditorDraft } from "./shared.js";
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
    dialogFixture: FixtureBridge;
  }
}

const target = document.querySelector<HTMLElement>("[data-dialog-fixture]");
if (target === null) {
  throw new Error("Missing Dialog fixture.");
}

const original = [...target.querySelectorAll('[data-ui-m3e^="dialog-"]')];
const serverMarkup = target.innerHTML;
let approved = false;
let refuseChange = false;
const agent = createAgent({
  allow: (step) => step.confirm === undefined || approved,
});

const options: FixtureOptions = {
  example: dialogExample(target.dataset.example),
  defaultOpen:
    target.dataset.controlled === "true"
      ? undefined
      : target.dataset.defaultOpen === "true",
  open:
    target.dataset.controlled === "true"
      ? target.dataset.defaultOpen === "true"
      : undefined,
  controlled: target.dataset.controlled === "true",
  omitBody: target.dataset.omitBody === "true",
  multipleBodies: target.dataset.multipleBodies === "true",
  omitHeadline: target.dataset.omitHeadline === "true",
  multipleHeadlines: target.dataset.multipleHeadlines === "true",
  directBody: target.dataset.directBody === "true",
  onOpenChange: (open, details) => {
    target.dataset.open = String(open);
    target.dataset.source = details.source;
    target.dataset.reason = details.reason;
    target.dataset.returned = details.returnValue ?? "";
    if (refuseChange) {
      details.cancel();
    }
  },
};

if (target.dataset.dialogFixture === "react") {
  await hydrateReactFixture(target, options);
} else if (target.dataset.dialogFixture === "web") {
  const element = target.querySelector<UiDialogElement>("ui-dialog");
  const alert = target.querySelector<UiAlertDialogElement>("ui-alert-dialog");
  if (element === null && alert === null) {
    throw new Error("Missing Web Dialog element.");
  }
  if (options.controlled === true) {
    window.addEventListener("dialog-fixture-controlled-open", (event) => {
      if (
        event instanceof CustomEvent &&
        typeof event.detail === "boolean" &&
        alert !== null
      ) {
        alert.open = event.detail;
      }
    });
  }
  const recordChange = (event: DialogEvents["openchange"]): void => {
    const { detail } = event;
    target.dataset.open = String(detail.value);
    target.dataset.source = detail.source;
    target.dataset.reason = detail.reason;
    target.dataset.returned = detail.returnValue ?? "";
    if (refuseChange) {
      event.preventDefault();
    }
  };
  if (element === null) {
    alert?.addEventListener("openchange", recordChange);
  } else {
    element.addEventListener("openchange", recordChange);
    alert?.addEventListener("openchange", (event) => {
      if (!event.detail.value && event.detail.returnValue === "discard") {
        resetEditorDraft(target);
        element.open = false;
      }
    });
  }

  await import("../../../packages/web/src/dialog/index.js");
} else {
  await hydrateSvelteFixture(target, options);
}

const normalize = (root: ParentNode): void => {
  // Foundation adds viewport values and browser-managed modal isolation when attaching.
  root.querySelector('[data-ui-m3e="dialog-backdrop"][hidden]')?.remove();
  root
    .querySelector('[data-ui-m3e="dialog-trigger"][inert]')
    ?.removeAttribute("inert");
  root
    .querySelector('[data-ui-m3e="dialog-trigger-wrapper"][inert]')
    ?.removeAttribute("inert");
  root
    .querySelector('[data-ui-m3e="dialog-backdrop"][popover="manual"]')
    ?.removeAttribute("popover");
  root
    .querySelector('[data-ui-m3e="dialog-content"][popover="manual"]')
    ?.removeAttribute("popover");
  for (const content of root.querySelectorAll<HTMLElement>(
    '[data-ui-m3e="dialog-content"]'
  )) {
    const trigger = content
      .closest('[data-ui-m3e="dialog"]')
      ?.querySelector<HTMLElement>('[data-ui-m3e="dialog-trigger"]');
    if (
      trigger !== undefined &&
      trigger !== null &&
      content.getAttribute("aria-labelledby") === trigger.id &&
      content.getAttribute("aria-label") === trigger.textContent?.trim()
    ) {
      content.removeAttribute("aria-label");
    }
    content.style.removeProperty("--dialog-stack");
    content.style.removeProperty("--keyboard-inset");
    content.style.removeProperty("--visual-viewport-height");
    content.style.removeProperty("--visual-viewport-top");
    content.style.removeProperty("--visual-viewport-width");
    if (content.getAttribute("style") === "") {
      content.removeAttribute("style");
    }
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node !== null) {
    const previous = node;
    node = walker.nextNode();
    if (previous instanceof Text && previous.textContent?.trim() === "") {
      previous.remove();
    }
  }
};

const server = document.createElement("template");
server.innerHTML = serverMarkup;

const equivalence = () => {
  const live = target.cloneNode(true);
  if (!(live instanceof HTMLElement)) {
    throw new TypeError("Expected a fixture element.");
  }
  normalize(server.content);
  normalize(live);
  return checkServerEquivalence(server.innerHTML, live);
};

window.dialogFixture = {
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
