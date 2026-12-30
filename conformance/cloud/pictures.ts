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

import { writeFile } from "node:fs/promises";
import nodePath from "node:path";
import process from "node:process";

import { PNG } from "pngjs";

import { frameworks } from "../fixtures/shared.js";
import type { Framework } from "../fixtures/shared.js";
import { isBounds, isObject, isViewport } from "./webdriver.js";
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
  if (family === "text-field") {
    return {
      path: `cases/text-field/${framework}?font=device`,
      ready: `#fields[data-framework="${framework}"][data-ready]`,
    };
  }
  const root = family === "loading-indicator" ? "loading" : family;
  return {
    path: `cases/${family}/${framework}`,
    ready: `[data-${root}-fixture="${framework}"][data-ready]`,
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

  const transient =
    "[data-starting-style], [data-ending-style], [data-ui-m3e-press-motion], [data-ui-m3e-switch-press-motion]";
  const settled = (element: HTMLElement) =>
    visible(element) &&
    !element.matches(transient) &&
    !element.querySelector(transient) &&
    !element
      .getAnimations({ subtree: true })
      .some(
        (animation) => animation.pending || animation.playState === "running"
      );

  const checkBounds = (target: HTMLElement, rect: DOMRect) => {
    const { left, top, width, height } = rect;
    if (
      width <= 0 ||
      height <= 0 ||
      left < 0 ||
      top < 0 ||
      rect.right > document.documentElement.clientWidth ||
      rect.bottom > document.documentElement.clientHeight
    ) {
      throw new Error(
        `${family} has empty or clipped bounds (${left}, ${top}, ${width}x${height}).`
      );
    }
    for (const [x, y] of [
      [0.5, 0.5],
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75],
    ]) {
      const hit = document.elementFromPoint(left + width * x, top + height * y);
      if (!target.contains(hit)) {
        throw new Error(`${family} is covered at (${x}, ${y}) of its bounds.`);
      }
    }
  };

  const waitForPresentation = async () => {
    const deadline = performance.now() + 5000;
    let previous: DOMRect | undefined;
    while (performance.now() < deadline) {
      // oxlint-disable-next-line promise/avoid-new, eslint/no-await-in-loop
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
      const target = requireElement(selector);
      const backdrop =
        family === "dialog"
          ? requireElement('[data-ui-m3e="dialog-backdrop"]')
          : null;
      if (
        !changed() ||
        !settled(target) ||
        (backdrop &&
          (!Object.hasOwn(backdrop.dataset, "open") || !settled(backdrop)))
      ) {
        previous = undefined;
        continue;
      }
      if (!previous) {
        target.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: "instant",
        });
        // oxlint-disable-next-line eslint/no-await-in-loop
        await document.fonts.ready;
        previous = target.getBoundingClientRect();
        continue;
      }
      const rect = target.getBoundingClientRect();
      const { left, top, width, height } = rect;
      if (
        previous.left !== left ||
        previous.top !== top ||
        previous.width !== width ||
        previous.height !== height
      ) {
        previous = rect;
        continue;
      }
      checkBounds(target, rect);
      return {
        selector,
        viewport: { width: innerWidth, height: innerHeight },
        bounds: { left, top, width, height },
        focused: target.matches(":focus-within"),
        hovered: target.matches(":hover"),
      };
    }
    throw new Error(
      `${family} did not reach its visible, settled state at ${selector}.`
    );
  };
  return await waitForPresentation();
};

// Hit testing skips covers with pointer-events: none. Each fixture is discarded after this capture.
const suppressPaint = async (selector: string) => {
  const target = document.querySelector<HTMLElement>(selector);
  if (!target) {
    throw new Error(`Missing picture target at ${selector}.`);
  }
  target.style.setProperty("transition", "none", "important");
  target.style.setProperty("opacity", "0", "important");
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
  return getComputedStyle(target).opacity === "0";
};

export const isBlank = (picture: PNG): boolean =>
  picture.data.every((channel, index) => index % 4 !== 3 || channel === 0) ||
  picture.data.every((channel, index) => channel === picture.data[index % 4]);

const capturePicture = async (
  session: Session,
  selector: string,
  name: string
): Promise<PNG> => {
  const bytes = await session.screenshot(selector);
  const picture = PNG.sync.read(bytes);
  const directory = process.env.WEBDRIVER_PICTURE_DIR;
  if (directory !== undefined && directory !== "") {
    await writeFile(nodePath.join(directory, `${name}.png`), bytes);
  }

  return picture;
};

export const captureMenuFrame = async (
  session: Session,
  phase: "before" | "first" | "idle"
): Promise<string> => {
  const picture = await capturePicture(
    session,
    "iframe",
    `menu-svelte-ltr-${phase}`
  );
  if (isBlank(picture)) {
    throw new Error(`Blank Menu frame at ${phase}.`);
  }
  return `${picture.width}x${picture.height}`;
};

const checkPicture = async (
  session: Session,
  selector: string,
  picture: PNG,
  framework: Framework,
  family: Family
) => {
  const failures: string[] = [];
  if (isBlank(picture)) {
    failures.push(`${framework} returned a blank ${family} picture.`);
  }
  if ((await session.evaluate(suppressPaint, selector, null)) !== true) {
    throw new Error(`Could not suppress paint for ${framework} ${family}.`);
  }
  const control = PNG.sync.read(await session.screenshot(selector));
  if (control.width !== picture.width || control.height !== picture.height) {
    failures.push(
      `${framework} ${family} picture changed size with paint suppressed (${picture.width}x${picture.height} to ${control.width}x${control.height}).`
    );
  } else if (control.data.equals(picture.data)) {
    failures.push(
      `${framework} ${family} target contributed no visible pixels.`
    );
  }

  return failures;
};

const difference = (first: PNG, picture: PNG): string => {
  const width = Math.max(first.width, picture.width);
  const height = Math.max(first.height, picture.height);
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const inFirst = x < first.width && y < first.height;
      const inPicture = x < picture.width && y < picture.height;
      if (
        inFirst !== inPicture ||
        (inFirst &&
          first.data.readUInt32BE((y * first.width + x) * 4) !==
            picture.data.readUInt32BE((y * picture.width + x) * 4))
      ) {
        count += 1;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
  }
  return `Differing pixel count ${count} including missing pixels, inclusive bounds (${left}, ${top}) to (${right}, ${bottom})`;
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
        !isViewport(result.viewport) ||
        !isBounds(result.bounds) ||
        typeof result.focused !== "boolean" ||
        typeof result.hovered !== "boolean"
      ) {
        throw new Error(`Invalid ${framework} ${name} result.`);
      }

      const picture = await capturePicture(
        session,
        result.selector,
        `${family}-${framework}`
      );
      const { bounds, viewport, focused, hovered } = result;
      console.info(
        `PASS ${framework} ${name} (${viewport.width}x${viewport.height} CSS viewport, bounds ${bounds.left}, ${bounds.top}, ${bounds.width}x${bounds.height}, focus within ${focused}, hover ${hovered}, PNG ${picture.width}x${picture.height})`
      );
      failures.push(
        ...(await checkPicture(
          session,
          result.selector,
          picture,
          framework,
          family
        ))
      );
      first ??= picture;
      if (
        picture.width !== first.width ||
        picture.height !== first.height ||
        !picture.data.equals(first.data)
      ) {
        failures.push(
          `${framework} differs from ${frameworks[0]} in size or RGBA pixels. ${difference(first, picture)}.`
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
