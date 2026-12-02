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

import type { NavigationOptions } from "../../../packages/core/src/behaviors/navigation/navigation.js";
import "../../../packages/web/src/navigation/index.js";
import { hydrateReactFixture } from "./react-client.js";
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
    navigationFixture: FixtureBridge;
  }
}

const target = document.querySelector<HTMLElement>("[data-navigation-fixture]");
if (target === null) {
  throw new Error("Missing Adaptive Navigation fixture.");
}

const originalNav = target.querySelector("nav");
const originalItems = [...target.querySelectorAll("nav button")];
const serverMarkup = target.innerHTML;
let approved = false;
let refuseChange = false;
const agent = createAgent({
  allow: (step) => step.confirm === undefined || approved,
});

const onValueChange: NonNullable<NavigationOptions["onValueChange"]> = (
  value,
  details
) => {
  target.dataset.requested = value;
  target.dataset.source = details.source;
  if (refuseChange) {
    details.cancel();
  }
};

const framework = target.dataset.navigationFixture;
if (framework === "react") {
  await hydrateReactFixture(target, onValueChange);
} else if (framework === "web") {
  const element = target.querySelector("ui-m3e-navigation");
  if (element === null) {
    throw new Error("Missing Web navigation element.");
  }
  element.addEventListener("valuechange", (event) => {
    if (!(event instanceof CustomEvent)) {
      return;
    }
    const details: unknown = event.detail;
    if (
      typeof details === "object" &&
      details !== null &&
      "value" in details &&
      "source" in details &&
      typeof details.value === "string" &&
      typeof details.source === "string"
    ) {
      target.dataset.requested = details.value;
      target.dataset.source = details.source;
      if (refuseChange) {
        event.preventDefault();
      }
    }
  });
} else {
  await hydrateSvelteFixture(target, onValueChange);
}

window.navigationFixture = {
  agent,
  approve: (value) => {
    approved = value;
  },
  refuseChange: (value) => {
    refuseChange = value;
  },
  keepsNodes: () =>
    target.querySelector("nav") === originalNav &&
    [...target.querySelectorAll("nav button")].every(
      (item, index) => item === originalItems[index]
    ) &&
    target.querySelectorAll("nav button").length === originalItems.length,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
};
target.dataset.ready = "";
