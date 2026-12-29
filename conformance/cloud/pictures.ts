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

import { PNG } from "pngjs";

import { frameworks } from "../fixtures/shared.js";
import type { Framework } from "../fixtures/shared.js";
import { isObject } from "./webdriver.js";
import type { Session } from "./webdriver.js";

const cases = [
  ["button", "Compose Button activation"],
  ["icon-button", "Icon Button activation and reduced-motion selection"],
  ["card", "Card activation"],
  ["dialog", "Dialog opening"],
  ["loading-indicator", "Loading Indicator progress"],
  ["menu", "Menu opening"],
  ["navigation", "Adaptive Navigation selection"],
  ["switch", "Switch selection"],
  ["text-field", "Text Field editing"],
] as const;

type Family = (typeof cases)[number][0];

const route = (family: Family, framework: Framework) => {
  if (family === "button" || family === "icon-button") {
    return {
      path: `fixtures/buttons-${framework}`,
      ready: `[data-button-pilot="${framework}"][data-ready]`,
    };
  }
  const root = family === "loading-indicator" ? "loading" : family;
  return {
    path: `cases/${family}/${framework}`,
    ready:
      family === "text-field"
        ? `#fields[data-framework="${framework}"][data-ready]`
        : `[data-${root}-fixture="${framework}"][data-ready]`,
  };
};

// WebDriver serializes this function alone into the active fixture.
const exercise = async (family: Family) => {
  const requireElement = (selector: string): HTMLElement => {
    const matches = document.querySelectorAll<HTMLElement>(selector);
    const [element] = matches;
    if (matches.length !== 1) {
      throw new Error(
        `${family} expected one ${selector}, found ${matches.length}.`
      );
    }
    return element;
  };
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- Serialized with the check.
  const visible = (element: HTMLElement) =>
    element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const click = (selector: string) => {
    const control = requireElement(selector);
    if (
      !(control instanceof HTMLButtonElement) ||
      !visible(control) ||
      control.disabled
    ) {
      throw new Error(`Expected an enabled, visible button at ${selector}.`);
    }
    control.click();
  };

  await document.fonts.ready;
  let selector: string;
  let changed: () => boolean;
  switch (family) {
    case "button": {
      selector = "button#primary-action";
      if (requireElement(selector).textContent.trim() !== "Compose") {
        throw new Error("Missing Compose label.");
      }
      click(`${selector}[data-count="0"]`);
      changed = () => requireElement(selector).dataset.count === "1";
      break;
    }
    case "icon-button": {
      selector = "button#primary-icon-toggle";
      click('button#primary-icon[data-count="0"]');
      requireElement(selector).dataset.uiM3eMotion = "reduced";
      click(`${selector}[aria-pressed="false"]`);
      changed = () =>
        requireElement("button#primary-icon").dataset.count === "1" &&
        requireElement(selector).matches('[aria-pressed="true"]');
      break;
    }
    case "card": {
      selector = 'button[data-ui-m3e="card"][data-agent-confirm]';
      requireElement('#card-result[data-count="0"]');
      const result = await window.cardFixture.agent(true);
      if (!result.ok) {
        throw new Error("Card activation was rejected.");
      }
      changed = () =>
        requireElement("#card-result").dataset.count === "1" &&
        requireElement("#card-result").textContent === "agent";
      break;
    }
    case "dialog": {
      selector = '[role="dialog"][aria-modal="true"]';
      requireElement(`${selector}[hidden]`);
      click('[data-ui-m3e="dialog-trigger"]');
      changed = () =>
        requireElement(selector).matches("[data-open]:not([hidden])");
      break;
    }
    case "loading-indicator": {
      selector = '[role="progressbar"][aria-label="Uploading photos"]';
      requireElement(`${selector}[aria-valuenow="0.76"]`);
      window.loadingIndicatorFixture.setValue(0.5);
      changed = () => requireElement(selector).matches('[aria-valuenow="0.5"]');
      break;
    }
    case "menu": {
      selector = '[role="menu"]';
      const trigger = '[data-ui-m3e="menu-trigger"]';
      requireElement(`${selector}[hidden]`);
      click(`${trigger}[aria-expanded="false"]`);
      changed = () =>
        requireElement(trigger).matches('[aria-expanded="true"]') &&
        requireElement(selector).matches("[data-open]:not([hidden])");
      break;
    }
    case "navigation": {
      selector = 'nav[data-ui-m3e="navigation"]';
      // The normal fixture leaves icon rendering to the app.
      const symbols = document.createElement("link");
      symbols.rel = "stylesheet";
      symbols.href = "/cases/navigation/picture-symbols.css";
      // oxlint-disable-next-line promise/avoid-new
      await new Promise<void>((resolve, reject) => {
        symbols.addEventListener(
          "load",
          () => {
            resolve();
          },
          { once: true }
        );
        symbols.addEventListener(
          "error",
          () => {
            reject(new Error("Navigation picture symbols did not load."));
          },
          { once: true }
        );
        document.head.append(symbols);
      });
      const current = () =>
        requireElement(`${selector} [aria-current="page"]`).textContent.trim();
      if (current() !== "Home") {
        throw new Error("Expected Home to be current.");
      }
      click(
        'button[data-ui-m3e="navigation-item"]:has([data-ui-m3e-symbol="search"])'
      );
      changed = () => current() === "Search";
      break;
    }
    case "switch": {
      selector =
        '[data-ui-m3e-density="0"] [role="switch"][aria-label="Notifications"]';
      click(`${selector}[aria-checked="false"]`);
      changed = () =>
        requireElement(selector).matches('[aria-checked="true"]') &&
        document.querySelector(
          '[data-ui-m3e-density="0"] input[name="notifications"]:checked'
        ) !== null;
      break;
    }
    case "text-field": {
      selector = '[data-ui-m3e="text-field"][data-variant="filled"]';
      const input = requireElement("#profile-display-name");
      if (!(input instanceof HTMLInputElement) || input.value !== "Ada") {
        throw new Error("Could not edit the display name.");
      }
      const result = await window.textFieldFixture.setName("Nadia");
      if (!result.ok) {
        throw new Error("Text Field editing was rejected.");
      }
      input.blur();
      changed = () =>
        input.value === "Nadia" &&
        requireElement(`${selector} [data-ui-m3e="text-field-count"]`)
          .textContent === "5 / 1,200";
      break;
    }
    default: {
      throw new Error(family satisfies never);
    }
  }

  const waitForPresentation = async () => {
    const deadline = performance.now() + 5000;
    let settled = 0;
    while (settled < 2) {
      // oxlint-disable-next-line promise/avoid-new, eslint/no-await-in-loop
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
      const target = requireElement(selector);
      const animating = target
        .getAnimations({ subtree: true })
        .some(
          (animation) => animation.pending || animation.playState === "running"
        );
      if (performance.now() > deadline) {
        throw new Error(
          `${family} did not reach its visible, settled state at ${selector}.`
        );
      }
      settled =
        changed() &&
        visible(target) &&
        !target.matches(
          "[data-starting-style], [data-ui-m3e-press-motion], [data-ui-m3e-switch-press-motion]"
        ) &&
        !animating
          ? settled + 1
          : 0;
    }
  };
  await waitForPresentation();
  await document.fonts.ready;
  return { selector, width: innerWidth, height: innerHeight };
};

export const comparePictures = async (
  session: Session,
  fixture: URL,
  logCheck: (name: string, failures: readonly string[]) => void
): Promise<void> => {
  /* oxlint-disable no-await-in-loop -- Capture each adapter in the same session. */
  for (const [family, name] of cases) {
    let first: PNG | undefined;
    const failures: string[] = [];
    for (const framework of frameworks) {
      const { path, ready } = route(family, framework);
      console.info(`Checking ${framework} ${name} at /${path}`);
      await session.navigate(new URL(path, fixture));
      const result = await session.evaluate(exercise, family, ready);
      if (
        !isObject(result) ||
        typeof result.selector !== "string" ||
        typeof result.width !== "number" ||
        typeof result.height !== "number"
      ) {
        throw new Error(`Invalid ${framework} ${name} result.`);
      }
      console.info(
        `PASS ${framework} ${name} (${result.width}x${result.height} CSS viewport)`
      );
      const picture = PNG.sync.read(await session.screenshot(result.selector));
      if (
        picture.data.every(
          (channel, index) => index % 4 !== 3 || channel === 0
        ) ||
        picture.data.every(
          (channel, index) => channel === picture.data[index % 4]
        )
      ) {
        failures.push(`${framework} returned a blank ${family} picture.`);
      }
      first ??= picture;
      if (
        picture.width !== first.width ||
        picture.height !== first.height ||
        !picture.data.equals(first.data)
      ) {
        failures.push(
          `${framework} differs from ${frameworks[0]} in size or RGBA pixels.`
        );
      }
    }
    logCheck(
      `${name} picture parity across ${frameworks.join(", ")} (${first?.width}x${first?.height})`,
      failures
    );
  }
  /* oxlint-enable no-await-in-loop */
};
