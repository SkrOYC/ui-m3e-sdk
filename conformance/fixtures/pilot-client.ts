import {
  checkAccessibility,
  captureParity,
  checkParity,
  checkAgentOperability,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ParitySnapshot, ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { hydrate, tick } from "svelte";

import Pilot from "./pilot.svelte";

declare global {
  interface Window {
    buttonPilot: {
      readonly accessibility: () => Promise<ReleaseGateResult>;
      readonly equivalence: (
        serverMarkup: string,
        root?: Element
      ) => ReleaseGateResult;
      readonly keepsNodes: () => boolean;
      readonly paritySnapshot: (name: string, tree: string) => ParitySnapshot;
      readonly parity: (pilots: readonly ParitySnapshot[]) => ReleaseGateResult;
      readonly operability: () => Promise<ReleaseGateResult>;
      readonly bareAgent: () => Promise<boolean>;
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
const tooltip = new URLSearchParams(location.search).has("tooltip");
if (framework === "react") {
  const { hydrateReactPilot } = await import("./pilot-react-client.js");
  await hydrateReactPilot(target, broken, undefined, tooltip);
} else if (framework === "web") {
  const { setupWebPilot } = await import("./pilot-web-client.js");
  await setupWebPilot(target);
  if (tooltip) {
    await import("@ui-sdk/web/tooltip");
  }
} else {
  hydrate(Pilot, { props: { broken, tooltip }, target });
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

const waitForPressedChange = async (control: Element): Promise<void> => {
  if (control.getAttribute("aria-pressed") !== "false") {
    return;
  }
  // The framework may commit the rendered state after the agent action returns.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    const finish = (): void => {
      observer.disconnect();
      clearTimeout(timeout);
      resolve();
    };
    const observer = new MutationObserver(finish);
    const timeout = setTimeout(finish, 1000);
    observer.observe(control, { attributeFilter: ["aria-pressed"] });
  });
};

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
  paritySnapshot: (name, tree) => captureParity(name, target, tree),
  parity: checkParity,
  bareAgent: async () => {
    const result = await bridge.act({
      steps: [
        { ref: "Bare publish", action: "press" },
        { ref: "Bare favorite", action: "setPressed", args: [false] },
      ],
    });
    return result.ok;
  },
  operability: async () =>
    await checkAgentOperability({
      action: "setPressed",
      after: "true",
      args: [true],
      before: "false",
      bridge: {
        snapshot: () => bridge.snapshot(),
        act: async (request) => {
          const result = await bridge.act(request);
          if (result.ok && controls.toggle !== null) {
            await waitForPressedChange(controls.toggle);
          }
          return result;
        },
      },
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
