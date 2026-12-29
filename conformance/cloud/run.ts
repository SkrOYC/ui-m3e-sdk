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

import process from "node:process";

import { PNG } from "pngjs";

import { frameworks } from "../fixtures/shared.js";
import type { Framework } from "../fixtures/shared.js";
import {
  checkButton,
  checkLoadingIndicator,
  checkMenuFallback,
  measureMenu,
  preparePicture,
} from "./checks.js";
import type { Bounds, ViewportSize } from "./checks.js";
import { startScriptBlockProxy } from "./script-block-proxy.js";
import { isLoopbackUrl, isObject, webdriver } from "./webdriver.js";
import type { Session } from "./webdriver.js";

type Target = "local" | "safari" | "firefox" | "edge" | "chrome" | "ios";

const compactViewport: ViewportSize = { height: 280, width: 280 };
const directions = ["ltr", "rtl"] as const;

const rootUrl = (name: string, fallback?: string): URL => {
  const raw = process.env[name] ?? fallback;
  if (raw === undefined || !URL.canParse(raw)) {
    throw new Error(`Set ${name} to an HTTP(S) URL.`);
  }
  const url = new URL(raw);
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error(
      `${name} must be an HTTP(S) base URL without credentials, query, or fragment.`
    );
  }
  if (!url.pathname.endsWith("/")) {
    url.pathname += "/";
  }
  return url;
};

const capabilitiesFrom = (target: Target): Record<string, unknown> => {
  const name = `WEBDRIVER_${target.toUpperCase()}_CAPABILITIES`;
  const raw = process.env[name];
  if (raw === undefined) {
    return {};
  }
  let capabilities: unknown;
  try {
    capabilities = JSON.parse(raw);
  } catch {
    throw new Error(`${name} must be a JSON object.`);
  }
  if (!isObject(capabilities)) {
    throw new Error(`${name} must be a JSON object.`);
  }
  return capabilities;
};

const exactVersion = /^(?:\d+\.)+\d+(?:esr)?$/u;
const iosVersion = /^18(?:\.\d+)*$/u;
const macPlatform = /^mac(?:os| os x)?(?:\s|$)/iu;

const requestedCapabilities = (target: Target): Record<string, unknown> => {
  const options = capabilitiesFrom(target);
  if (target === "local") {
    return { browserName: "chrome", ...options };
  }
  if (target === "safari") {
    return { ...options, browserName: "safari", platformName: "mac" };
  }
  if (target === "ios") {
    return {
      ...options,
      browserName: "safari",
      platformName: "ios",
      "safari:useSimulator": true,
      "safari:platformVersion": "18",
      "safari:deviceType": "iPhone",
    };
  }
  const name = `WEBDRIVER_${target.toUpperCase()}_VERSION`;
  const version = process.env[name];
  if (version === undefined || !exactVersion.test(version)) {
    throw new Error(`Set ${name} to the exact browser version.`);
  }
  return {
    ...options,
    browserName: target === "edge" ? "MicrosoftEdge" : target,
    browserVersion: version,
  };
};

const matchesBrowserName = (
  target: Target,
  requested: string,
  actual: string
): boolean => {
  const normalized = actual.toLowerCase();
  if (target === "edge") {
    return normalized === "microsoftedge" || normalized === "msedge";
  }
  return normalized === requested.toLowerCase();
};

const checkSimulator = (
  requested: Record<string, unknown>,
  returned: Record<string, unknown>
): void => {
  const version = returned["safari:platformVersion"];
  const device = requested["safari:deviceUDID"];
  const actual = returned["safari:deviceUDID"];
  if (
    typeof version !== "string" ||
    !iosVersion.test(version) ||
    returned["safari:useSimulator"] !== true ||
    returned["safari:deviceType"] !== "iPhone" ||
    (typeof device === "string" &&
      (typeof actual !== "string" ||
        actual.toLowerCase() !== device.toLowerCase()))
  ) {
    throw new Error(
      "Could not confirm the requested iOS 18 iPhone Simulator identity."
    );
  }
  console.info(`Confirmed iPhone Simulator on iOS ${version}.`);
};

const sessionLabel = (
  target: Target,
  requested: Record<string, unknown>,
  returned: unknown
): string => {
  if (
    !isObject(returned) ||
    typeof returned.browserName !== "string" ||
    typeof returned.browserVersion !== "string" ||
    typeof returned.platformName !== "string"
  ) {
    throw new Error(
      "WebDriver did not return the browser name, browser version, and platform."
    );
  }
  const { browserName, browserVersion, platformName } = returned;
  const actual = `${browserName} ${browserVersion} on ${platformName}`;
  if (
    typeof requested.browserName !== "string" ||
    !matchesBrowserName(target, requested.browserName, browserName)
  ) {
    throw new Error(
      `Expected browser ${String(requested.browserName)}. WebDriver selected ${actual}.`
    );
  }
  if (target === "safari" && !macPlatform.test(platformName)) {
    throw new Error(
      `Expected desktop macOS Safari. WebDriver selected ${actual}.`
    );
  }
  if (
    target === "ios" &&
    (platformName.toLowerCase() !== "ios" || !iosVersion.test(browserVersion))
  ) {
    throw new Error(`Expected iOS 18.x Safari. WebDriver selected ${actual}.`);
  }
  if (target === "ios") {
    checkSimulator(requested, returned);
  }
  if (
    requested.platformName === "linux" &&
    platformName.toLowerCase() !== "linux"
  ) {
    throw new Error(`Expected Linux. WebDriver selected ${actual}.`);
  }
  if (
    target !== "local" &&
    typeof requested.browserVersion === "string" &&
    browserVersion !== requested.browserVersion
  ) {
    throw new Error(
      `Expected ${target} ${requested.browserVersion}. WebDriver selected ${actual}.`
    );
  }
  return actual;
};

const strings = (value: unknown): value is readonly string[] =>
  Array.isArray(value) &&
  value.every((item: unknown) => typeof item === "string");

const gatePair = (value: unknown): value is readonly [unknown, unknown] =>
  Array.isArray(value) && value.length === 2;

const isViewport = (value: unknown): value is ViewportSize =>
  isObject(value) &&
  typeof value.width === "number" &&
  typeof value.height === "number";

const isBounds = (value: unknown): value is Bounds =>
  isObject(value) &&
  typeof value.left === "number" &&
  typeof value.top === "number" &&
  isViewport(value);

const gateFailures = (name: string, gate: unknown): readonly string[] => {
  if (
    !isObject(gate) ||
    gate.name !== name ||
    typeof gate.pass !== "boolean" ||
    !strings(gate.failures)
  ) {
    throw new Error(`The fixture returned an invalid ${name} result.`);
  }
  if (gate.pass && gate.failures.length === 0) {
    return [];
  }
  return gate.failures.length > 0
    ? gate.failures
    : [`The ${name} check failed.`];
};

const logCheck = (name: string, failures: readonly string[]): void => {
  if (failures.length === 0) {
    console.info(`PASS ${name}`);
    return;
  }
  console.error(`FAIL ${name}\n  ${failures.join("\n  ")}`);
  process.exitCode = 1;
};

const runFramework = async (
  session: Session,
  fixture: URL,
  framework: Framework,
  requireNoScope: boolean
): Promise<void> => {
  await session.navigate(new URL(`fixtures/${framework}`, fixture));
  const button = await session.evaluate(
    checkButton,
    framework,
    `[data-fixture="${framework}"][data-ready]`
  );
  if (!gatePair(button)) {
    throw new Error("The button fixture returned an invalid result.");
  }
  const [accessibility, touchTarget] = button;
  logCheck(`${framework} button accessibility and touch target`, [
    ...gateFailures("accessibility", accessibility),
    ...gateFailures("touch-target", touchTarget),
  ]);

  await session.navigate(
    new URL(`cases/loading-indicator/${framework}?motion=full`, fixture)
  );
  const loading = await session.evaluate(
    checkLoadingIndicator,
    requireNoScope,
    "[data-loading-fixture][data-ready]"
  );
  if (
    !isObject(loading) ||
    typeof loading.scopeSupported !== "boolean" ||
    !strings(loading.failures)
  ) {
    throw new Error(
      "The Loading Indicator fixture returned an invalid result."
    );
  }
  logCheck(
    `${framework} Loading Indicator server equivalence and region motion (CSS @scope ${loading.scopeSupported ? "supported" : "unavailable"})`,
    [...gateFailures("server-equivalence", loading.gate), ...loading.failures]
  );
};

const comparePictures = async (
  session: Session,
  fixture: URL
): Promise<void> => {
  const selector = "button#primary-action";
  let first: PNG | undefined;
  const failures: string[] = [];
  /* oxlint-disable no-await-in-loop -- Capture each adapter in the same session. */
  for (const framework of frameworks) {
    await session.navigate(new URL(`fixtures/buttons-${framework}`, fixture));
    if (
      (await session.evaluate(
        preparePicture,
        selector,
        `[data-button-pilot="${framework}"][data-ready]`
      )) !== true
    ) {
      throw new Error(`Expected a visible ${framework} Compose Button.`);
    }
    const picture = PNG.sync.read(await session.screenshot(selector));
    if (
      picture.data.every(
        (channel, index) => channel === picture.data[index % 4]
      )
    ) {
      failures.push(`${framework} returned a blank Button picture.`);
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
  /* oxlint-enable no-await-in-loop */
  logCheck(
    `Compose Button picture parity across ${frameworks.join(", ")} (${first?.width}x${first?.height})`,
    failures
  );
};

const runMenuChecks = async (
  session: Session,
  fixture: URL,
  requireNoAnchor: boolean,
  touch: boolean
): Promise<void> => {
  if (!isLoopbackUrl(fixture)) {
    throw new Error(
      "WEBDRIVER_FIXTURE_URL must use loopback for the script-blocked Menu check."
    );
  }

  const proxy = await startScriptBlockProxy(fixture);
  try {
    for (const framework of frameworks) {
      for (const direction of directions) {
        const hostUrl = new URL("__viewport__", proxy.url);
        hostUrl.searchParams.set("width", String(compactViewport.width));
        hostUrl.searchParams.set("height", String(compactViewport.height));
        hostUrl.searchParams.set(
          "src",
          `/cases/menu/${framework}?case=edge&open=true&dir=${direction}`
        );
        // One session has one active fixture document at a time.
        // oxlint-disable-next-line eslint/no-await-in-loop
        await session.navigate(hostUrl);
        if (touch) {
          console.info(
            `Measuring ${framework} ${direction} Menu in the same-origin frame.`
          );
        }
        // oxlint-disable-next-line eslint/no-await-in-loop
        const start = await session.evaluate(
          measureMenu,
          { ...compactViewport, touch },
          null
        );
        if (
          !isObject(start) ||
          !isBounds(start.popup) ||
          !isBounds(start.trigger) ||
          typeof start.scrollTop !== "number"
        ) {
          throw new Error("Invalid initial Menu bounds.");
        }
        const { popup, trigger, scrollTop } = start;
        const started = performance.now();
        if (touch) {
          console.info("Sending a WebDriver mouse drag for iOS touch input.");
        }
        // oxlint-disable-next-line eslint/no-await-in-loop
        await session.scroll(
          Math.round(popup.left + popup.width / 2),
          Math.round(popup.top + popup.height * (touch ? 0.9 : 0.5)),
          compactViewport.height,
          touch
        );
        if (touch) {
          console.info(
            `Drag command completed in ${Math.round(performance.now() - started)} ms. Checking trusted touch and Menu reachability.`
          );
        }
        // oxlint-disable-next-line eslint/no-await-in-loop
        const menu = await session.evaluate(
          checkMenuFallback,
          {
            direction,
            start: { popup, trigger, scrollTop },
            expectedViewport: compactViewport,
            requireNoAnchor,
            touch,
          },
          null
        );
        if (
          !isObject(menu) ||
          typeof menu.anchorSupported !== "boolean" ||
          !isViewport(menu.viewport) ||
          !strings(menu.failures)
        ) {
          throw new Error("The Menu fixture returned an invalid result.");
        }
        logCheck(
          `${framework} initially open edge Menu without scripts via ${touch ? "touch" : "wheel"} in ${direction} (${menu.viewport.width}x${menu.viewport.height}, CSS anchor positioning with anchor-scope ${menu.anchorSupported ? "supported" : "unavailable"})`,
          menu.failures
        );
      }
    }
  } finally {
    await proxy.close();
  }
};

const run = async (): Promise<void> => {
  const [target, extra] = process.argv.slice(2);
  if (
    extra !== undefined ||
    (target !== undefined &&
      target !== "safari" &&
      target !== "firefox" &&
      target !== "edge" &&
      target !== "ios" &&
      target !== "chrome" &&
      target !== "local")
  ) {
    throw new Error(
      "Usage: pnpm conformance:cloud [local|safari|firefox|edge|chrome|ios]"
    );
  }
  const targets: readonly Target[] =
    target === undefined ? ["safari", "firefox"] : [target];
  const sessions = targets.map((browser) => ({
    browser,
    capabilities: requestedCapabilities(browser),
  }));
  const endpoint = rootUrl("WEBDRIVER_URL");
  const fixture = rootUrl(
    "WEBDRIVER_FIXTURE_URL",
    target === "local" ? "http://127.0.0.1:4173/" : undefined
  );
  const driver = webdriver(endpoint, process.env.WEBDRIVER_AUTHORIZATION);

  for (const { browser, capabilities } of sessions) {
    try {
      // A remote endpoint may have only one available browser slot.
      // oxlint-disable-next-line eslint/no-await-in-loop
      await driver.withSession(capabilities, async (session) => {
        console.info(
          `WebDriver ${browser}: ${sessionLabel(browser, capabilities, session.capabilities)}`
        );
        const floor =
          browser === "firefox" && capabilities.browserVersion === "128.0";
        const requireNoAnchor =
          floor ||
          ((browser === "chrome" || browser === "edge") &&
            typeof capabilities.browserVersion === "string" &&
            capabilities.browserVersion.startsWith("126."));
        if (browser === "ios") {
          await runMenuChecks(session, fixture, true, true);
          return;
        }
        for (const framework of frameworks) {
          // One session has one active fixture document at a time.
          // oxlint-disable-next-line eslint/no-await-in-loop
          await runFramework(session, fixture, framework, floor);
        }
        await runMenuChecks(session, fixture, requireNoAnchor, false);
        await comparePictures(session, fixture);
      });
    } catch (error: unknown) {
      console.error(
        `FAIL ${browser}: ${error instanceof Error ? error.message : "WebDriver session failed."}`
      );
      process.exitCode = 1;
    }
  }
};

try {
  await run();
} catch (error: unknown) {
  console.error(
    error instanceof Error ? error.message : "WebDriver conformance failed."
  );
  process.exitCode = 1;
}
