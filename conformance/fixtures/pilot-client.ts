import {
  checkAccessibility,
  captureParity,
  checkParity,
  checkAgentOperability,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { hydrate, tick } from "svelte";

import Pilot from "./pilot.svelte";
import { frameworks } from "./shared.js";
import type { Framework } from "./shared.js";

declare global {
  interface Window {
    buttonPilot: {
      readonly accessibility: () => Promise<ReleaseGateResult>;
      readonly equivalence: (
        serverMarkup: string,
        root?: Element
      ) => ReleaseGateResult;
      readonly keepsNodes: () => boolean;
      readonly parity: (
        pilots: Readonly<
          Record<Framework, { readonly markup: string; readonly tree: string }>
        >
      ) => ReleaseGateResult;
      readonly operability: () => Promise<ReleaseGateResult>;
      readonly touchTarget: () => ReleaseGateResult;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-button-pilot]");
if (target === null) {
  throw new TypeError("Missing Button pilot fixture");
}
const originalParts = [...target.querySelectorAll("[data-ui-m3e]")];
const broken = Object.hasOwn(target.dataset, "broken");
const framework = target.dataset.buttonPilot;
if (framework === "react") {
  const { hydrateReactPilot } = await import("./pilot-react-client.js");
  await hydrateReactPilot(target, broken);
} else if (framework === "web") {
  const { setupWebPilot } = await import("./pilot-web-client.js");
  await setupWebPilot(target);
} else {
  hydrate(Pilot, { props: { broken }, target });
  await tick();
}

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
  equivalence: (serverMarkup, root = target) =>
    checkServerEquivalence(serverMarkup, root),
  keepsNodes: () => {
    const parts = [...target.querySelectorAll("[data-ui-m3e]")];
    return (
      originalParts.length === parts.length &&
      parts.every((part, index) => part === originalParts[index])
    );
  },
  parity: (pilots) =>
    checkParity(
      frameworks.map((name) => {
        const page = document.createElement("template");
        const { markup, tree } = pilots[name];
        page.innerHTML = markup;
        const wrapper = document.createElement("div");
        wrapper.append(page.content);
        if (name === "web") {
          for (const host of wrapper.querySelectorAll(
            "ui-m3e-button, ui-m3e-icon-button"
          )) {
            const control = host.querySelector(
              ":scope > :is(ui-button, ui-toggle) > button"
            );
            if (control === null) {
              throw new TypeError("Missing the native pilot control.");
            }
            host.replaceWith(control);
          }
        }
        return captureParity(name, wrapper, tree);
      })
    ),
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
