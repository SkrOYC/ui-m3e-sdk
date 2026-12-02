import { checkAgentOperability } from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";
import { hydrate, tick } from "svelte";

import { mixedPilotCases } from "./pilot-cases.js";
import MixedPilot from "./pilot-mixed.svelte";
import { hydrateReactPilot } from "./pilot-react-client.js";
import { setupWebPilot } from "./pilot-web-client.js";
import type { Framework } from "./shared.js";

declare global {
  interface Window {
    mixedPilotOperability: (
      framework: Framework,
      id: string
    ) => Promise<ReleaseGateResult>;
  }
}

const target = (framework: Framework): HTMLElement => {
  const wrapper = document.querySelector<HTMLElement>(
    `[data-pilot-framework="${framework}"]`
  );
  if (wrapper === null) {
    throw new Error(`Missing ${framework} pilot fixture.`);
  }
  return wrapper;
};

hydrate(MixedPilot, { target: target("svelte") });
await Promise.all([
  tick(),
  hydrateReactPilot(target("react"), false, mixedPilotCases.react),
  setupWebPilot(target("web")),
]);

const bridge = createAgent();

window.mixedPilotOperability = async (framework, id) => {
  const specimen = mixedPilotCases[framework].find((entry) => entry.id === id);
  const control = target(framework).querySelector(`#${id}`);
  const label =
    specimen?.family === "button"
      ? specimen.label
      : specimen?.attributes?.["aria-label"];
  if (label === undefined || !(control instanceof HTMLButtonElement)) {
    throw new Error(`Missing mixed ${framework} pilot toggle ${id}.`);
  }
  return await checkAgentOperability({
    action: "setPressed",
    after: "true",
    args: [true],
    before: "false",
    bridge,
    label,
    observe: () => control.getAttribute("aria-pressed"),
    state: { key: "pressed", value: false },
  });
};

const root = document.querySelector<HTMLElement>("[data-button-pilot='mixed']");
if (root === null) {
  throw new Error("Missing mixed Button pilot.");
}
root.dataset.ready = "";
