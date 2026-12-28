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

import { attachProgressBehavior } from "./behavior.js";
import Fixture from "./fixture.svelte";

declare global {
  interface Window {
    progressFixture: {
      readonly accessibility: typeof checkAccessibility;
      readonly equivalence: () => ReleaseGateResult;
      readonly forcedColors: () => ReleaseGateResult;
      readonly freeze: (id: string, timeMs: number) => number;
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

const target = document.querySelector<HTMLElement>("[data-progress-fixture]");
if (target === null) {
  throw new Error("Missing Progress Indicator fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.progressFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("./web.js");
} else {
  hydrate(Fixture, { target });
  await tick();
}

attachProgressBehavior(target);

const indicator = (id: string): HTMLElement => {
  const element = target.querySelector<HTMLElement>(
    `[data-progress-id="${id}"]`
  );
  if (element === null) {
    throw new Error(`Missing Progress Indicator ${id}.`);
  }
  return element;
};

const forcedColors = (): ReleaseGateResult => {
  const samples: ForcedColorsCase[] = [];
  const add = (
    id: string,
    part: string,
    name: string,
    systemColors: ForcedColorsCase["systemColors"]
  ): void => {
    const control = indicator(id).querySelector(`[data-ui-m3e="${part}"]`);
    if (control instanceof Element) {
      samples.push({ control, name, systemColors });
    }
  };
  add("circular-wavy-value-50", "progress-active", "circular active", [
    { property: "stroke", value: "Highlight" },
  ]);
  add("circular-wavy-value-50", "progress-track", "circular track", [
    { property: "stroke", value: "GrayText" },
  ]);
  add("circular-flat-value-50", "progress-active", "circular flat active", [
    { property: "stroke", value: "Highlight" },
  ]);
  add("circular-flat-value-50", "progress-track", "circular flat track", [
    { property: "stroke", value: "GrayText" },
  ]);
  add("linear-flat-value-50", "progress-stop", "linear stop", [
    { property: "fill", value: "Highlight" },
  ]);
  const button = target.querySelector("[data-progress-button]");
  const buttonLabel = target.querySelector("[data-progress-button-label]");
  const buttonIcon = target.querySelector("[data-progress-button-icon]");
  if (button !== null) {
    samples.push({
      control: button,
      name: "button composition",
      systemColors: [
        { property: "background-color", value: "ButtonFace" },
        { property: "border-color", value: "ButtonText" },
        { property: "color", value: "ButtonText" },
      ],
    });
  }
  if (buttonLabel !== null) {
    samples.push({
      control: buttonLabel,
      name: "button label",
      systemColors: [{ property: "color", value: "ButtonText" }],
    });
  }
  if (buttonIcon !== null) {
    samples.push({
      control: buttonIcon,
      name: "button icon",
      systemColors: [{ property: "color", value: "ButtonText" }],
    });
  }
  add("button-progress", "progress-active", "button indicator arc", [
    { property: "stroke", value: "Highlight" },
  ]);
  return checkForcedColors(samples);
};

const rtl = (): ReleaseGateResult => {
  const pairs: { readonly end: Element; readonly start: Element }[] = [];
  for (const button of target.querySelectorAll<HTMLElement>(
    "[data-progress-button]"
  )) {
    const start = button.querySelector("[data-progress-button-icon]");
    const end = button.querySelector("[data-progress-button-label]");
    if (start instanceof Element && end instanceof Element) {
      pairs.push({ end, start });
    }
  }
  return checkRtl(pairs);
};

const freeze = (id: string, timeMs: number): number => {
  const root = indicator(id);
  const animations = root.getAnimations({ subtree: true });
  let count = 0;
  for (const animation of animations) {
    animation.pause();
    animation.currentTime = timeMs;
    count += 1;
  }
  for (const svg of root.querySelectorAll("svg")) {
    if (svg.querySelector("animate") !== null) {
      svg.setCurrentTime(timeMs / 1000);
      svg.pauseAnimations();
      count += 1;
    }
  }
  return count;
};

window.progressFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  forcedColors,
  freeze,
  parity: (snapshots) => checkParity(snapshots),
  reducedMotion: async () => {
    const control = target.querySelector<HTMLButtonElement>(
      '[data-progress-action="determine"][data-progress-target="transition-linear"]'
    );
    const subject = indicator("transition-linear");
    if (control === null) {
      throw new Error("Missing Progress Indicator reduced motion control.");
    }
    return await checkReducedMotion({
      activate: () => {
        control.click();
      },
      hasFeedback: () => subject.dataset.state === "determinate",
      maximumFadeMs: 200,
      root: subject,
    });
  },
  rtl,
  snapshot: (name, tree) => captureParity(name, target, tree),
  touchTargets: () =>
    checkTouchTargets(
      [...target.querySelectorAll<HTMLButtonElement>("button")].map(
        (button) => ({
          control: button,
          name:
            button.getAttribute("aria-label") ??
            button.textContent?.trim() ??
            "Button",
        })
      )
    ),
};
target.dataset.ready = "";
