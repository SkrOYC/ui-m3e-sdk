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
import type {
  ForcedColorsCase,
  ParitySnapshot,
  ReleaseGateResult,
} from "@ui-m3e-sdk/testing";
import { hydrate, tick } from "svelte";

import Fixture from "./fixture.svelte";
import { attachButtonGroup } from "./group.js";

declare global {
  interface Window {
    buttonGroupFixture: {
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

const target = document.querySelector<HTMLElement>(
  "[data-button-group-fixture]"
);
if (target === null) {
  throw new Error("Missing Button Group fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.buttonGroupFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("./web.js");
} else {
  hydrate(Fixture, { target });
  await tick();
}

const groups = (): HTMLElement[] => [
  ...target.querySelectorAll<HTMLElement>('[data-ui-m3e="button-group"]'),
];

for (const group of groups()) {
  attachButtonGroup(group);
}

const buttonsIn = (group: HTMLElement): HTMLButtonElement[] =>
  [...group.querySelectorAll<HTMLButtonElement>(":scope > button")].filter(
    (button) => button.matches("[data-ui-m3e]")
  );

const accessibleName = (button: HTMLButtonElement): string =>
  button.getAttribute("aria-label") ??
  button.querySelector('[data-ui-m3e="button-label"]')?.textContent?.trim() ??
  "Button";

const output = target.querySelector<HTMLOutputElement>("#button-group-result");
target.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || output === null) {
    return;
  }
  const button = event.target.closest<HTMLButtonElement>(
    'button[data-ui-m3e="button"], button[data-ui-m3e="icon-button"]'
  );
  if (button === null || !target.contains(button)) {
    return;
  }
  const group = button.closest('[data-ui-m3e="button-group"]');
  if (group === null || !target.contains(group)) {
    return;
  }
  const count = Number(output.dataset.count ?? "0") + 1;
  output.dataset.count = String(count);
  const name = accessibleName(button);
  output.dataset.last = name;
  const pressed = button.getAttribute("aria-pressed");
  output.dataset.state = pressed ?? "action";
  output.textContent = String(count);
});

const forcedColors = (): ReleaseGateResult => {
  const samples: ForcedColorsCase[] = [];
  const standard = target.querySelector<HTMLButtonElement>(
    '[data-group-id="standard-color-filled"] > button'
  );
  const standardSurface = standard?.querySelector<HTMLElement>(
    '[data-ui-m3e="button-surface"]'
  );
  if (standard !== null && standardSurface instanceof HTMLElement) {
    samples.push(
      {
        control: standard,
        name: "standard group button",
        systemColors: [{ property: "outline-color", value: "CanvasText" }],
      },
      {
        control: standardSurface,
        name: "standard group surface",
        systemColors: [
          { property: "background-color", value: "ButtonFace" },
          { property: "color", value: "ButtonText" },
        ],
      }
    );
  }
  const selected = target.querySelector<HTMLButtonElement>(
    '[data-group-id="connected-single"] > button[aria-pressed="true"]'
  );
  const selectedSurface = selected?.querySelector<HTMLElement>(
    '[data-ui-m3e="button-surface"]'
  );
  if (selected !== null && selectedSurface instanceof HTMLElement) {
    samples.push({
      control: selectedSurface,
      name: "selected connected surface",
      systemColors: [
        { property: "background-color", value: "CanvasText" },
        { property: "color", value: "Canvas" },
      ],
    });
  }
  return checkForcedColors(samples);
};

window.buttonGroupFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  forcedColors,
  parity: (snapshots) => checkParity(snapshots),
  reducedMotion: async () => {
    const control = target.querySelector<HTMLButtonElement>(
      '[data-group-id="standard-color-tonal"] > button:nth-child(2)'
    );
    if (control === null) {
      throw new Error("Missing Button Group reduced motion control.");
    }
    try {
      return await checkReducedMotion({
        root: control,
        activate: () => {
          control.dispatchEvent(
            new PointerEvent("pointerdown", {
              bubbles: true,
              button: 0,
              pointerId: 1,
            })
          );
        },
        hasFeedback: () => Object.hasOwn(control.dataset, "uiM3ePressed"),
        maximumFadeMs: 200,
      });
    } finally {
      control.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 1,
        })
      );
    }
  },
  rtl: () => {
    const pairs = groups().flatMap((group) => {
      const buttons = buttonsIn(group);
      const [first] = buttons;
      const last = buttons.at(-1);
      if (first === undefined || last === undefined || first === last) {
        return [];
      }
      return [{ end: last, start: first }];
    });
    return checkRtl(pairs);
  },
  snapshot: (name, tree) => captureParity(name, target, tree),
  touchTargets: () =>
    checkTouchTargets(
      groups().flatMap((group) =>
        buttonsIn(group).map((button) => ({
          control: button,
          name: accessibleName(button),
        }))
      )
    ),
};
target.dataset.ready = "";
