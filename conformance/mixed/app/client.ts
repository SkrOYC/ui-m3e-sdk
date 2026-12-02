import "@ui-m3e-sdk/core/css/index.css";
import "@ui-m3e-sdk/web/css/buttons.css";
import { checkAccessibility } from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { hydrate, tick } from "svelte";

import { ReactFixture } from "./react-fixture.js";
import SvelteFixture from "./svelte-fixture.svelte";

declare global {
  interface Window {
    checkMixedAccessibility: () => Promise<ReleaseGateResult>;
  }
}

const target = (id: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`#${id}`);
  if (element === null) {
    throw new Error(`Missing mixed fixture element ${id}.`);
  }
  return element;
};

window.checkMixedAccessibility = checkAccessibility;

await import("@ui-m3e-sdk/web/switch");
const web = target("web");
web.dataset.isolatedSwitch = String(
  customElements.get("ui-m3e-switch") !== undefined &&
    customElements.get("ui-m3e-button") === undefined &&
    customElements.get("ui-m3e-navigation") === undefined
);
await Promise.all([
  import("@ui-m3e-sdk/web/button"),
  import("@ui-m3e-sdk/web/card"),
  import("@ui-m3e-sdk/web/dialog"),
  import("@ui-m3e-sdk/web/icon-button"),
  import("@ui-m3e-sdk/web/loading-indicator"),
  import("@ui-m3e-sdk/web/menu"),
  import("@ui-m3e-sdk/web/navigation"),
  import("@ui-m3e-sdk/web/text-field"),
]);
const { ButtonElement, TextFieldElement } = await import("@ui-m3e-sdk/web");
web.dataset.barrel = String(
  ButtonElement === customElements.get("ui-m3e-button") &&
    TextFieldElement === customElements.get("ui-m3e-text-field")
);
web.dataset.ready = "";

const react = target("react");
hydrateRoot(
  react,
  createElement(ReactFixture, {
    onReady: () => {
      react.dataset.ready = "";
    },
  })
);
const svelte = target("svelte");
hydrate(SvelteFixture, { target: svelte });
await tick();
svelte.dataset.exports = Object.keys(await import("@ui-m3e-sdk/svelte")).join(
  " "
);
svelte.dataset.ready = "";
