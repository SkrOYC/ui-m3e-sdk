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
  checkForcedColors,
  checkParity,
  checkReducedMotion,
  checkRtl,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ParitySnapshot, ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { hydrate, tick } from "svelte";

import Fixture from "./fixture.svelte";
import { attachFabPress } from "./press.js";

declare global {
  interface Window {
    fabFixture: {
      readonly accessibility: typeof checkAccessibility;
      readonly equivalence: () => ReleaseGateResult;
      readonly forcedColors: () => ReleaseGateResult;
      readonly parity: (
        snapshots: readonly ParitySnapshot[]
      ) => ReleaseGateResult;
      readonly reducedMotion: () => Promise<ReleaseGateResult>;
      readonly rtl: () => ReleaseGateResult;
      readonly snapshot: (name: string, tree: string) => ParitySnapshot;
      readonly touchTargets: () => ReleaseGateResult;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-fab-fixture]");
if (target === null) {
  throw new Error("Missing FAB fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.fabFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("./web.js");
} else {
  hydrate(Fixture, { target });
  await tick();
}

const controls = [
  ...target.querySelectorAll<HTMLButtonElement>('[data-ui-m3e="fab"]'),
];
for (const control of controls) {
  attachFabPress(control);
}

const output = target.querySelector<HTMLOutputElement>("#fab-result");
target.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || output === null) {
    return;
  }
  const control = event.target.closest<HTMLButtonElement>(
    '[data-ui-m3e="fab"]'
  );
  if (control === null || !target.contains(control)) {
    return;
  }
  const last =
    control.getAttribute("aria-label") ??
    control.querySelector('[data-ui-m3e="fab-label"]')?.textContent?.trim() ??
    "FAB";
  const count = Number(output.dataset.count ?? "0") + 1;
  output.dataset.count = String(count);
  output.dataset.last = last;
  output.textContent = String(count);
});

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const forcedColors = (): ReleaseGateResult => {
  const samples = controls
    .filter(
      (control) =>
        control.dataset.size === "medium" &&
        control.dataset.extended === "false"
    )
    .slice(0, 1)
    .flatMap((control) => {
      const container = control.querySelector(marker("fab-container"));
      if (container === null) {
        return [];
      }
      return [
        {
          control,
          name: "FAB control",
          systemColors: [{ property: "outline-color", value: "CanvasText" }],
        },
        {
          control: container,
          name: "FAB container",
          systemColors: [
            { property: "background-color", value: "ButtonFace" },
            { property: "color", value: "ButtonText" },
          ],
        },
      ];
    });
  return checkForcedColors(samples);
};

window.fabFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  forcedColors,
  parity: (snapshots) => checkParity(snapshots),
  reducedMotion: async () => {
    const control = controls.find(
      (candidate) => candidate.getAttribute("aria-label") === "Scan document"
    );
    if (control === undefined) {
      throw new Error("Missing states FAB control.");
    }
    try {
      return await checkReducedMotion({
        root: control,
        activate: () => {
          control.dispatchEvent(
            new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })
          );
        },
        hasFeedback: () => Object.hasOwn(control.dataset, "uiM3ePressed"),
        maximumFadeMs: 200,
      });
    } finally {
      control.dispatchEvent(
        new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })
      );
    }
  },
  rtl: () =>
    checkRtl(
      controls.flatMap((control) => {
        if (control.dataset.extended !== "true") {
          return [];
        }
        const start = control.querySelector(marker("fab-icon"));
        const end = control.querySelector(marker("fab-label"));
        return start === null || end === null ? [] : [{ end, start }];
      })
    ),
  snapshot: (name, tree) => captureParity(name, target, tree),
  touchTargets: () =>
    checkTouchTargets(
      controls.map((control) => ({
        control,
        name:
          control.getAttribute("aria-label") ??
          control.querySelector(marker("fab-label"))?.textContent?.trim() ??
          "FAB",
      }))
    ),
};
target.dataset.ready = "";
