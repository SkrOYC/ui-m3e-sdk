import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";

import { ReactPilot } from "./pilot-react.js";

export const hydrateReactPilot = async (
  target: HTMLElement,
  broken: boolean
): Promise<void> => {
  // React signals completion through a commit callback.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    hydrateRoot(
      target,
      createElement(ReactPilot, { broken, onReady: resolve }),
      {
        onRecoverableError: reject,
      }
    );
  });
};
