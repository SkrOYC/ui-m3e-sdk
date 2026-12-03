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

import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";

import type { Framework } from "../fixtures/shared.js";

interface LoadingReport {
  readonly gate: ReleaseGateResult;
  readonly scopeSupported: boolean;
  readonly failures: readonly string[];
}

export const waitForFixture = async (selector: string): Promise<void> => {
  if (document.querySelector(selector) !== null) {
    return;
  }
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    const observer = new MutationObserver(() => {
      if (document.querySelector(selector) !== null) {
        observer.disconnect();
        clearTimeout(timeout);
        resolve();
      }
    });
    observer.observe(document.documentElement, {
      attributeFilter: ["data-ready"],
      childList: true,
      subtree: true,
    });
    const timeout = setTimeout(() => {
      observer.disconnect();
      reject(new Error("The fixture did not activate."));
    }, 10_000);
  });
};

export const checkButton = async (
  framework: Framework
): Promise<readonly [ReleaseGateResult, ReleaseGateResult]> => [
  await window.fixtureGates.accessibility(),
  window.fixtureGates.touchTarget(framework),
];

export const checkLoadingIndicator = (
  requireNoScope: boolean
): LoadingReport => {
  const region = document.querySelector<HTMLElement>("[data-loading-fixture]");
  const shape = region?.querySelector(
    '[data-ui-m3e="loading-indicator"][data-ui-m3e-progress="indeterminate"] [data-ui-m3e="loading-indicator-shape"]'
  );
  if (region === null || shape === null || shape === undefined) {
    throw new Error("The Loading Indicator fixture did not activate.");
  }

  const gate = window.loadingIndicatorFixture.equivalence();
  const style = new CSSStyleSheet();
  style.replaceSync("@scope (body) { body { color: inherit; } }");
  const scopeSupported = style.cssRules.length > 0;
  const failures: string[] = [];
  if (requireNoScope && scopeSupported) {
    failures.push(
      "This Firefox supports CSS @scope. The no-@scope case needs the measured browser floor."
    );
  }

  const original = region.dataset.uiM3eMotion;
  try {
    region.dataset.uiM3eMotion = "full";
    const full = getComputedStyle(shape).animationName;
    region.dataset.uiM3eMotion = "reduced";
    const reduced = getComputedStyle(shape).animationName;
    region.dataset.uiM3eMotion = "full";
    const restored = getComputedStyle(shape).animationName;
    if (!full.includes("ui-m3e-loading-indicator-morph")) {
      failures.push(
        `Full region motion should use the morph. Observed ${full}.`
      );
    }
    if (reduced !== "ui-m3e-loading-indicator-fade") {
      failures.push(
        `Reduced region motion should use only the fade. Observed ${reduced}.`
      );
    }
    if (restored !== full) {
      failures.push(
        `Restoring full region motion should restore ${full}. Observed ${restored}.`
      );
    }
  } finally {
    if (original === undefined) {
      delete region.dataset.uiM3eMotion;
    } else {
      region.dataset.uiM3eMotion = original;
    }
  }

  return { failures, gate, scopeSupported };
};
