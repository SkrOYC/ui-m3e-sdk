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

export interface ViewportSize {
  readonly height: number;
  readonly width: number;
}

export interface Bounds extends ViewportSize {
  readonly left: number;
  readonly top: number;
}

export interface MenuStart {
  readonly popup: Bounds;
  readonly trigger: Bounds;
  readonly scrollTop: number;
}

export interface MenuCheckInput {
  readonly start: MenuStart;
  readonly direction: "ltr" | "rtl";
  readonly expectedViewport: ViewportSize;
  readonly requireNoAnchor: boolean;
}

interface MenuReport {
  readonly anchorSupported: boolean;
  readonly failures: readonly string[];
  readonly viewport: ViewportSize;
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

export const preparePicture = async (selector: string): Promise<boolean> => {
  const button = document.querySelector(selector);
  await document.fonts.ready;
  return (
    button instanceof HTMLButtonElement &&
    button.textContent.trim() === "Compose" &&
    button.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
  );
};

export const measureMenu = async (
  expected: ViewportSize
): Promise<MenuStart> => {
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- WebDriver serializes this function alone.
  const loadFixture = async () => {
    const src = new URL(location.href).searchParams.get("src");
    if (src === null || src === "") {
      throw new Error("Missing requested Menu fixture URL.");
    }
    const target = new URL(src, location.href).href;
    // The initial about:blank document can already be complete. Host load waits for the eager iframe.
    if (document.readyState !== "complete") {
      // oxlint-disable-next-line promise/avoid-new
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          reject(new Error(`Timed out loading Menu fixture ${target}.`));
        }, 10_000);
        window.addEventListener(
          "load",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    }
    const frame = document.querySelector("iframe");
    const child = frame?.contentDocument;
    if (!frame || child?.URL !== target || child.readyState !== "complete") {
      throw new Error(
        `Expected a loaded same-origin Menu frame at ${target}. Observed ${child?.URL ?? "no accessible document"} (${child?.readyState ?? "unknown"}).`
      );
    }
    const popup = child.querySelector('[role="menu"]');
    const trigger = child.querySelector('[data-ui-m3e="menu-trigger"]');
    const fixture = child.querySelector("[data-menu-fixture]");
    if (!fixture || !popup || !trigger) {
      throw new Error(
        `Incomplete Menu markup at ${target}. Found fixture=${Boolean(fixture)}, popup=${Boolean(popup)}, trigger=${Boolean(trigger)}.`
      );
    }
    return { frame, child, popup, trigger, target };
  };
  const { frame, child, popup, trigger, target } = await loadFixture();
  await child.fonts.ready;
  // Let the frame and its scrollable layer reach the compositor before input.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
  // WebDriver acts in top-level viewport coordinates.
  const rect = frame.getBoundingClientRect();
  if (
    rect.top !== 0 ||
    rect.left !== 0 ||
    rect.width !== expected.width ||
    rect.height !== expected.height ||
    (window.visualViewport?.scale ?? 1) !== 1
  ) {
    throw new Error(
      `Expected an unscaled Menu frame at the viewport origin. Observed ${rect.left}, ${rect.top}, ${rect.width}x${rect.height} at scale ${window.visualViewport?.scale}.`
    );
  }
  if (frame.contentDocument !== child) {
    throw new Error(`Menu document changed while measuring ${target}.`);
  }
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- WebDriver serializes this function alone.
  const bounds = (element: Element): Bounds => {
    const { top, left, width, height } = element.getBoundingClientRect();
    return { top, left, width, height };
  };
  return {
    popup: bounds(popup),
    trigger: bounds(trigger),
    scrollTop: popup.scrollTop,
  };
};

export const checkMenuFallback = async (
  input: MenuCheckInput
): Promise<MenuReport> => {
  const frame = document.querySelector("iframe");
  const child = frame?.contentDocument;
  if (!frame || !child || !child.defaultView) {
    throw new Error("Lost the same-origin Menu frame.");
  }
  const viewport: ViewportSize = {
    height: child.defaultView.innerHeight,
    width: child.defaultView.innerWidth,
  };
  const anchorSupported = CSS.supports(
    "(inset-block-start: anchor(self-end)) and (anchor-scope: all)"
  );
  const failures: string[] = [];
  const check = (ok: boolean, message: string): void => {
    if (!ok) {
      failures.push(message);
    }
  };
  const inViewport = (rect: DOMRect): boolean =>
    rect.width > 0 &&
    rect.height > 0 &&
    rect.left >= 0 &&
    rect.top >= 0 &&
    rect.right <= viewport.width &&
    rect.bottom <= viewport.height;

  check(
    !(input.requireNoAnchor && anchorSupported),
    "This browser supports CSS anchor positioning with anchor-scope. The Menu fallback case requires the combined condition to be false."
  );
  check(
    viewport.width === input.expectedViewport.width &&
      viewport.height === input.expectedViewport.height,
    `Expected ${input.expectedViewport.width} x ${input.expectedViewport.height} CSS viewport for the Menu fallback check. Observed ${viewport.width} x ${viewport.height}.`
  );
  check(
    child.querySelectorAll("script").length === 0,
    "Page scripts were present; the Menu check requires page scripts blocked."
  );
  check(
    child.documentElement.dir === input.direction,
    `Expected document direction ${input.direction}. Observed ${child.documentElement.dir}.`
  );

  const fixture = child.querySelector<HTMLElement>("[data-menu-fixture]");
  const popup = child.querySelector<HTMLElement>('[role="menu"]');
  const trigger = child.querySelector<HTMLElement>(
    '[data-ui-m3e="menu-trigger"]'
  );
  if (fixture === null || popup === null || trigger === null) {
    throw new Error("The Menu fixture markup did not render.");
  }
  check(
    !Object.hasOwn(fixture.dataset, "ready"),
    "The Menu fixture activated even though scripts are blocked."
  );
  check(
    !Object.hasOwn(popup.dataset, "side"),
    "The Menu popup received data-side even though scripts are blocked."
  );

  const { start } = input;
  const style = child.defaultView.getComputedStyle(popup);
  check(
    (style.overflowY === "auto" || style.overflowY === "scroll") &&
      popup.scrollHeight > popup.clientHeight,
    `Expected vertical Menu overflow. Observed ${style.overflowY}, ${popup.scrollHeight}/${popup.clientHeight}px.`
  );
  check(
    Object.hasOwn(popup.dataset, "open") && style.position === "fixed",
    "Expected an initially open, fixed Menu at the compact viewport."
  );
  // Wheel input may finish before the compositor commits the scroll.
  const deadline = performance.now() + 3000;
  while (
    popup.scrollTop + popup.clientHeight < popup.scrollHeight - 1 &&
    performance.now() < deadline
  ) {
    // oxlint-disable-next-line promise/avoid-new, eslint/no-await-in-loop
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  }
  check(
    popup.scrollTop > start.scrollTop,
    `WebDriver input did not move the Menu from scrollTop ${start.scrollTop}.`
  );
  const before = popup.getBoundingClientRect();
  const triggerBefore = trigger.getBoundingClientRect();
  check(
    inViewport(before),
    `Menu popup bounds (${before.left}, ${before.top}, ${before.width}x${before.height}) fell outside viewport ${viewport.width}x${viewport.height}.`
  );
  check(
    inViewport(triggerBefore),
    `Menu trigger bounds (${triggerBefore.left}, ${triggerBefore.top}, ${triggerBefore.width}x${triggerBefore.height}) fell outside viewport ${viewport.width}x${viewport.height}.`
  );

  const actions = [
    ...popup.querySelectorAll<HTMLElement>(
      '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'
    ),
  ];
  check(
    actions.length === 6,
    `Expected 6 Menu actions. Observed ${actions.length}.`
  );

  const insidePopup = (rect: DOMRect): boolean =>
    inViewport(rect) &&
    rect.top >= before.top - 1 &&
    rect.bottom <= before.bottom + 1 &&
    rect.left >= before.left - 1 &&
    rect.right <= before.right + 1;

  const checkStable = (): void => {
    for (const [first, second, label] of [
      [start.popup, popup.getBoundingClientRect(), "Menu popup"],
      [start.trigger, trigger.getBoundingClientRect(), "Menu trigger"],
    ] as const) {
      check(
        [
          first.left - second.left,
          first.top - second.top,
          first.width - second.width,
          first.height - second.height,
        ].every((delta) => Math.abs(delta) <= 0.5),
        `${label} bounds shifted while scrolling Menu actions.`
      );
    }
  };
  checkStable();
  const lastAction = actions.at(-1);
  check(
    lastAction !== undefined && insidePopup(lastAction.getBoundingClientRect()),
    `WebDriver input did not reveal the last Menu action. Scroll offset ${start.scrollTop} to ${popup.scrollTop}px, maximum ${popup.scrollHeight - popup.clientHeight}px.`
  );
  for (const [index, action] of actions.entries()) {
    action.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "instant",
    });
    const rect = action.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = child.elementFromPoint(x, y);
    check(
      insidePopup(rect) &&
        action.checkVisibility({
          checkOpacity: true,
          checkVisibilityCSS: true,
        }) &&
        document.elementFromPoint(x, y) === frame &&
        action.contains(hit),
      `Menu action ${index + 1} was clipped, hidden or covered (${rect.left}, ${rect.top}, ${rect.width}x${rect.height}).`
    );
    checkStable();
  }

  return { anchorSupported, failures, viewport };
};
