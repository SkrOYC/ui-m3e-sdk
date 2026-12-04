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
  captureParity,
  checkAccessibility,
  checkServerEquivalence,
} from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { hydrate, tick } from "svelte";

import { TextFields } from "./fixture.js";
import SvelteTextFields from "./fixture.svelte";

const root = document.querySelector<HTMLElement>("#fields");
if (root === null) {
  throw new TypeError("Missing text field fixtures.");
}

const originalMarkup = root.innerHTML;
const originalInputs = [...root.querySelectorAll("input, textarea")];
const originalRequiredMarks = [
  ...root.querySelectorAll('[data-ui-m3e="text-field-required-mark"]'),
];

const ready = (): void => {
  root.dataset.ready = "";
};

const { framework } = root.dataset;
const ssrStates = Object.hasOwn(root.dataset, "ssrStates");
const expressive = Object.hasOwn(root.dataset, "expressive");
const { locale } = root.dataset;
if (framework === undefined) {
  throw new TypeError("Missing text field framework.");
}
switch (framework) {
  case "react": {
    hydrateRoot(
      root,
      createElement(TextFields, {
        expressive,
        locale,
        onReady: ready,
        ssrStates,
      }),
      {
        onRecoverableError: (error) => {
          throw error;
        },
      }
    );
    break;
  }
  case "svelte": {
    hydrate(SvelteTextFields, {
      props: { expressive, locale, ssrStates },
      target: root,
    });
    await tick();
    ready();
    break;
  }
  case "web": {
    await import("../../../packages/web/src/text-field/text-field.js");
    ready();
    break;
  }
  default: {
    throw new TypeError("Unknown text field framework.");
  }
}

root.querySelector("[data-clear-amount]")?.addEventListener("click", () => {
  const amount = root.querySelector<HTMLInputElement>("#amount");
  if (amount !== null) {
    amount.setRangeText("", 0, amount.value.length, "end");
    amount.dispatchEvent(new InputEvent("input", { bubbles: true }));
    amount.focus();
  }
});

const agent = createAgent();

declare global {
  interface Window {
    textFieldFixture: {
      readonly accessibility: typeof checkAccessibility;
      readonly equivalence: () => ReturnType<typeof checkServerEquivalence>;
      readonly keepsInputs: () => boolean;
      readonly keepsRequiredMarks: () => boolean;
      readonly parity: () => ReturnType<typeof captureParity>;
      readonly setName: (
        value: string
      ) => ReturnType<ReturnType<typeof createAgent>["act"]>;
    };
  }
}

window.textFieldFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(originalMarkup, root),
  keepsInputs: () =>
    originalInputs.every(
      (input) => input === root.querySelector(`#${CSS.escape(input.id)}`)
    ),
  keepsRequiredMarks: () =>
    originalRequiredMarks.length > 0 &&
    originalRequiredMarks.every((mark) => mark.isConnected),
  parity: () => captureParity("web", root, "text fields"),
  setName: async (value) =>
    await agent.act({
      steps: [{ action: "setValue", args: [value], ref: "Display name" }],
    }),
};
