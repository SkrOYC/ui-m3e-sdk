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

import { attachCheckboxBehavior } from "./behavior.js";
import Fixture from "./fixture.svelte";
import { formId, formOutputId } from "./shared.js";

declare global {
  interface Window {
    checkboxFixture: {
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

const target = document.querySelector<HTMLElement>("[data-checkbox-fixture]");
if (target === null) {
  throw new Error("Missing Checkbox fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.checkboxFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("./web.js");
} else {
  hydrate(Fixture, { target });
  await tick();
}

attachCheckboxBehavior(target);

const form = target.querySelector<HTMLFormElement>(`#${formId}`);
const output = target.querySelector<HTMLOutputElement>(`#${formOutputId}`);
if (form !== null && output !== null) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    output.textContent = JSON.stringify([...new FormData(form)]);
  });
  form.addEventListener("reset", () => {
    output.textContent = "";
  });
}

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const fields = (): HTMLElement[] => [
  ...target.querySelectorAll<HTMLElement>(marker("checkbox-field")),
];

const inputs = (): HTMLInputElement[] => [
  ...target.querySelectorAll<HTMLInputElement>(marker("checkbox-input")),
];

const labelOf = (input: HTMLInputElement): string =>
  input
    .closest(marker("checkbox-field"))
    ?.querySelector(marker("checkbox-label"))
    ?.textContent?.trim() ?? "Checkbox";

const forcedColors = (): ReleaseGateResult => {
  const samples: ForcedColorsCase[] = [];
  const sample = (
    id: string,
    name: string,
    systemColors: ForcedColorsCase["systemColors"]
  ): void => {
    const control = target.querySelector(
      `[data-checkbox-id="${id}"] ${marker("checkbox-container")}`
    );
    if (control instanceof HTMLElement) {
      samples.push({ control, name, systemColors });
    }
  };
  sample("state-checked", "checked checkbox container", [
    { property: "background-color", value: "Highlight" },
    { property: "color", value: "HighlightText" },
  ]);
  sample("state-unchecked", "unchecked checkbox container", [
    { property: "background-color", value: "ButtonFace" },
  ]);
  sample("state-disabled-checked", "disabled checkbox container", [
    { property: "background-color", value: "GrayText" },
    { property: "color", value: "Canvas" },
  ]);
  return checkForcedColors(samples);
};

window.checkboxFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  forcedColors,
  parity: (snapshots) => checkParity(snapshots),
  reducedMotion: async () => {
    const input = target.querySelector<HTMLInputElement>(
      '[data-checkbox-id="state-unchecked"] [data-ui-m3e="checkbox-input"]'
    );
    if (input === null) {
      throw new Error("Missing Checkbox reduced motion control.");
    }
    return await checkReducedMotion({
      activate: () => {
        input.click();
      },
      hasFeedback: () => input.checked,
      maximumFadeMs: 200,
      root: input.closest(marker("checkbox-field")) ?? input,
    });
  },
  rtl: () =>
    checkRtl(
      fields().flatMap((field) => {
        const start = field.querySelector(marker("checkbox-control"));
        const end = field.querySelector(marker("checkbox-label"));
        return start === null || end === null ? [] : [{ end, start }];
      })
    ),
  snapshot: (name, tree) => captureParity(name, target, tree),
  touchTargets: () =>
    checkTouchTargets(
      inputs().map((input) => ({
        control: input,
        name: labelOf(input),
      }))
    ),
};
target.dataset.ready = "";
