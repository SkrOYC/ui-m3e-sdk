import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { hydrate, tick } from "svelte";

import { setupProbes } from "./probes.js";
import { ReactSpecimen } from "./react-specimen.js";
import SvelteSpecimen from "./svelte-specimen.svelte";

const activate = async (wrapper: HTMLElement): Promise<void> => {
  const markReady = () => {
    wrapper.dataset.ready = "";
  };
  if (wrapper.dataset.fixture === "react") {
    hydrateRoot(wrapper, createElement(ReactSpecimen, { onReady: markReady }));
    return;
  }
  if (wrapper.dataset.fixture === "svelte") {
    hydrate(SvelteSpecimen, { target: wrapper });
    await tick();
  } else {
    await customElements.whenDefined("ui-button");
    const host = wrapper.querySelector("ui-button");
    const button = host?.querySelector("button");
    if (host === null || button === null || button === undefined) {
      throw new Error("The Web specimen is missing its button.");
    }
    host.addEventListener("action", () => {
      button.dataset.count = String(Number(button.dataset.count) + 1);
    });
  }
  markReady();
};

setupProbes();
await Promise.all([import("@ui-sdk/web/button"), import("@ui-sdk/web/switch")]);

document.querySelector("#feedback")?.addEventListener("click", (event) => {
  if (event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.setAttribute("aria-pressed", "true");
  }
});

await Promise.all(
  [...document.querySelectorAll<HTMLElement>("[data-fixture]")].map(activate)
);
