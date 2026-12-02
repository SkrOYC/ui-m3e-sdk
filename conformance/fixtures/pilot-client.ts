import {
  checkAccessibility,
  checkAgentOperability,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/svelte/agent";
import { hydrate, tick } from "svelte";

import Pilot from "./pilot.svelte";

declare global {
  interface Window {
    buttonPilot: {
      readonly accessibility: () => Promise<ReleaseGateResult>;
      readonly equivalence: (serverMarkup: string) => ReleaseGateResult;
      readonly operability: () => Promise<ReleaseGateResult>;
      readonly touchTarget: () => ReleaseGateResult;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-button-pilot]");
if (target === null) {
  throw new TypeError("Missing Button pilot fixture");
}
hydrate(Pilot, {
  props: { broken: Object.hasOwn(target.dataset, "broken") },
  target,
});
await tick();

const controls = {
  action: document.querySelector("#primary-action"),
  icon: document.querySelector("#primary-icon"),
  toggle: document.querySelector("#primary-toggle"),
  iconToggle: document.querySelector("#primary-icon-toggle"),
};
if (
  !(controls.icon instanceof HTMLButtonElement) ||
  !(controls.action instanceof HTMLButtonElement)
) {
  throw new TypeError("Missing Button pilot controls");
}
const { action, icon } = controls;

const bridge = createAgent();

window.buttonPilot = {
  accessibility: checkAccessibility,
  equivalence: (serverMarkup) => checkServerEquivalence(serverMarkup, target),
  operability: async () =>
    await checkAgentOperability({
      action: "setPressed",
      after: "true",
      args: [true],
      before: "false",
      bridge,
      label: "Keep draft",
      observe: () => controls.toggle?.getAttribute("aria-pressed"),
      state: { key: "pressed", value: false },
    }),
  touchTarget: () =>
    checkTouchTargets([
      { control: action, name: "Button" },
      { control: icon, name: "Icon Button" },
    ]),
};

target.dataset.ready = "";
