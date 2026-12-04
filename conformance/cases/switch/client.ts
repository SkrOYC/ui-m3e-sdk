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

import {
  checkAccessibility,
  checkReducedMotion,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { hydrate, tick } from "svelte";

import Fixture from "./fixture.svelte";
import { formId } from "./shared.js";

declare global {
  interface Window {
    switchFixture: {
      readonly act: (
        action: "toggle" | "setChecked",
        args?: boolean[]
      ) => ReturnType<ReturnType<typeof createAgent>["act"]>;
      readonly accessibility: typeof checkAccessibility;
      readonly reducedMotion: () => ReturnType<typeof checkReducedMotion>;
      readonly equivalence: () => ReturnType<typeof checkServerEquivalence>;
      readonly touchTargets: () => ReturnType<typeof checkTouchTargets>;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-switch-fixture]");
if (target === null) {
  throw new Error("Missing Switch fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.switchFixture;
const stacked = Object.hasOwn(target.dataset, "switchStacked");
const enter = Object.hasOwn(target.dataset, "switchEnter");
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target, stacked, enter);
} else if (framework === "web") {
  await import("../../../packages/web/src/switch/index.js");
} else {
  hydrate(Fixture, { props: { enter, stacked }, target });
  await tick();
}

const form = document.querySelector(`#${formId}`);
const enterForm = document.querySelector<HTMLFormElement>("#switch-enter-form");
if (enter && enterForm === null) {
  throw new Error("Missing Switch Enter fixture form.");
}
if (enterForm !== null) {
  enterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    enterForm.dataset.submissions = String(
      Number(enterForm.dataset.submissions ?? 0) + 1
    );
    enterForm.dataset.values = JSON.stringify([...new FormData(enterForm)]);
  });
}
if (framework === "web" && enterForm !== null) {
  enterForm.querySelector("ui-m3e-switch")?.addEventListener(
    "keydown",
    (event) => {
      if (
        !(event instanceof KeyboardEvent) ||
        event.key !== "Enter" ||
        !(event.target instanceof HTMLButtonElement)
      ) {
        return;
      }
      const control = event.target;
      control.dataset.entryChecked = control.getAttribute("aria-checked") ?? "";
      control.dataset.entryPrevented = String(event.defaultPrevented);
      if (Object.hasOwn(control.dataset, "cancelEnter")) {
        event.preventDefault();
      }
    },
    { capture: true }
  );
}
const output = document.querySelector("#switch-result");
if (!(form instanceof HTMLFormElement) || output === null) {
  throw new Error("Missing Switch fixture form.");
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  output.textContent = JSON.stringify([...new FormData(form)]);
});

const agent = createAgent();
window.switchFixture = {
  act: async (action, args) => {
    const ref = agent
      .snapshot()
      .find((entry) => entry.label === "Notifications")?.ref;
    if (ref === undefined) {
      throw new Error("Missing Notifications agent entry.");
    }
    return await agent.act({ steps: [{ action, args, ref }] });
  },
  accessibility: checkAccessibility,
  reducedMotion: async () => {
    const control = target.querySelector<HTMLButtonElement>(
      '[aria-label="Notifications"]'
    );
    if (control === null) {
      throw new Error("Missing Notifications switch.");
    }
    return await checkReducedMotion({
      root: control,
      activate: () => {
        control.click();
      },
      hasFeedback: () => control.getAttribute("aria-checked") === "true",
      maximumFadeMs: 200,
    });
  },
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  touchTargets: () =>
    checkTouchTargets(
      [...target.querySelectorAll("[data-ui-m3e='switch']")].map((control) => ({
        control,
        name: control.getAttribute("aria-label") ?? "Switch",
      }))
    ),
};
target.dataset.ready = "";
