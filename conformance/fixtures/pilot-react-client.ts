import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";

import type { PilotCase } from "./pilot-cases.js";
import { ReactPilot } from "./pilot-react.js";

export const hydrateReactPilot = async (
  target: HTMLElement,
  broken: boolean,
  mixedCases?: readonly PilotCase[],
  tooltip = false
): Promise<void> => {
  // React signals completion through a commit callback.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    hydrateRoot(
      target,
      createElement(ReactPilot, {
        broken,
        mixedCases,
        onReady: resolve,
        tooltip,
      }),
      {
        onRecoverableError: reject,
      }
    );
  });
};
