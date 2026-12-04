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
import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { hydrate, tick } from "svelte";

import { LoadingIndicatorFixture } from "./fixture-react.js";
import SvelteFixture from "./fixture.svelte";

interface FixtureBridge {
  readonly agent: ReturnType<typeof createAgent>;
  readonly keepsNodes: () => boolean;
  readonly equivalence: () => ReturnType<typeof checkServerEquivalence>;
  readonly setValue: (value: number | null) => void;
}

declare global {
  interface Window {
    loadingIndicatorFixture: FixtureBridge;
  }
}

const target = document.querySelector<HTMLElement>("[data-loading-fixture]");
if (target === null) {
  throw new Error("Missing Loading Indicator fixture.");
}

const serverMarkup = target.innerHTML;
const compositions = target.dataset.loadingCompositions !== undefined;
const parts = () => [...target.querySelectorAll("[data-ui-m3e]")];
const originals = parts();
let setValue: ((value: number | null) => void) | undefined;
const connect = (setter: (value: number | null) => void): void => {
  setValue = setter;
};

if (target.dataset.loadingFixture === "web") {
  await import("../../../packages/web/src/loading-indicator/index.js");
  const progress = target.querySelectorAll("ui-m3e-loading-indicator[value]");
  connect((value) => {
    for (const indicator of progress) {
      if (value === null) {
        indicator.removeAttribute("value");
      } else {
        indicator.setAttribute("value", String(value));
      }
    }
  });
} else if (target.dataset.loadingFixture === "react") {
  // React signals completion through its commit.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    hydrateRoot(
      target,
      createElement(LoadingIndicatorFixture, {
        compositions,
        connect: (setter) => {
          connect(setter);
          resolve();
        },
      }),
      { onRecoverableError: reject }
    );
  });
} else {
  hydrate(SvelteFixture, { props: { compositions, connect }, target });
  await tick();
}

window.loadingIndicatorFixture = {
  agent: createAgent(),
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  keepsNodes: () =>
    parts().length === originals.length &&
    parts().every((part, index) => part === originals[index]),
  setValue: (value) => setValue?.(value),
};
target.dataset.ready = "";
