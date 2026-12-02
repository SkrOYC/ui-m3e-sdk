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
} from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { hydrate, tick } from "svelte";

import Fixture from "./fixture.svelte";
import { activate, label, setVeto, vetoState } from "./shared.js";

declare global {
  interface Window {
    cardFixture: {
      readonly accessibility: typeof checkAccessibility;
      readonly reducedMotion: () => ReturnType<typeof checkReducedMotion>;
      readonly agent: (approved: boolean) => Promise<{
        readonly actions: readonly string[];
        readonly confirmation: string | undefined;
        readonly ok: boolean;
      }>;
      readonly equivalence: () => ReturnType<typeof checkServerEquivalence>;
      readonly setVeto: typeof setVeto;
      readonly probe: (label: string) => Promise<{
        readonly actions: readonly string[];
        readonly ok: boolean;
      }>;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-card-fixture]");
if (target === null) {
  throw new Error("Missing Card fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.cardFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("../../../packages/web/src/card/index.js");
  const cards = target.querySelectorAll("ui-m3e-card");
  for (const card of cards) {
    card.addEventListener("activate", (event) => {
      if (!(event instanceof CustomEvent)) {
        return;
      }
      if (vetoState.veto) {
        event.preventDefault();
        return;
      }
      const detail: unknown = event.detail;
      if (
        typeof detail === "object" &&
        detail !== null &&
        "source" in detail &&
        (detail.source === "agent" ||
          detail.source === "keyboard" ||
          detail.source === "virtual" ||
          detail.source === "mouse")
      ) {
        activate(undefined, { source: detail.source });
      }
    });
  }
} else {
  hydrate(Fixture, { target });
  await tick();
}

let approved = false;
let confirmation: string | undefined;
const agent = createAgent({
  allow: (step) => {
    confirmation = step.confirm;
    return approved;
  },
});

window.cardFixture = {
  accessibility: checkAccessibility,
  reducedMotion: async () => {
    const control = target.querySelector<HTMLButtonElement>(
      '[data-clickable="true"]:not(:disabled)'
    );
    if (control === null) {
      throw new Error("Missing clickable Card.");
    }
    const result = await checkReducedMotion({
      root: control,
      activate: () => {
        control.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })
        );
      },
      hasFeedback: () => Object.hasOwn(control.dataset, "uiM3ePressed"),
      maximumFadeMs: 200,
    });
    control.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })
    );
    return result;
  },
  setVeto,
  probe: async (name) => {
    const actions =
      agent.snapshot().find((entry) => entry.label === name)?.actions ?? [];
    const result = await agent.act({
      steps: [{ action: "activate", ref: name }],
    });
    return { actions, ok: result.ok };
  },
  agent: async (allow) => {
    approved = allow;
    confirmation = undefined;
    const actions =
      agent.snapshot().find((entry) => entry.label === label)?.actions ?? [];
    const result = await agent.act({
      steps: [{ action: "activate", ref: label }],
    });
    return { actions, confirmation, ok: result.ok };
  },
  equivalence: () => checkServerEquivalence(serverMarkup, target),
};
target.dataset.ready = "";
