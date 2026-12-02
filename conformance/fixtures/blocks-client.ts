import {
  checkAccessibility,
  checkReducedMotion,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";

import { connectBlocksSpecimen } from "./blocks-specimen.js";

declare global {
  interface Window {
    blocksSpecimen: {
      readonly accessibility: () => Promise<ReleaseGateResult>;
      readonly equivalence: (markup: string) => ReleaseGateResult;
      readonly reducedMotion: () => Promise<ReleaseGateResult>;
      readonly touchTarget: () => ReleaseGateResult;
    };
  }
}

const root = document.querySelector("main");
const control = root?.querySelector("button");
if (root === null || control === null || control === undefined) {
  throw new TypeError("Missing the Building Blocks fixture.");
}

connectBlocksSpecimen(control);
window.blocksSpecimen = {
  accessibility: checkAccessibility,
  equivalence: (markup) => checkServerEquivalence(markup, root),
  reducedMotion: async () =>
    await checkReducedMotion({
      root: control,
      activate: () => {
        control.click();
      },
      hasFeedback: () => control.getAttribute("aria-pressed") === "true",
      maximumFadeMs: 150,
    }),
  touchTarget: () =>
    checkTouchTargets([{ control, name: "Remember preference" }]),
};
root.dataset.ready = "";
