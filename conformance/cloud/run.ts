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
import { setTimeout as delay } from "node:timers/promises";

import { frameworks } from "../fixtures/shared.js";
import type { Framework } from "../fixtures/shared.js";
import {
  checkButton,
  checkLoadingIndicator,
  checkMenuFallback,
  measureMenu,
} from "./checks.js";
import type { ViewportSize } from "./checks.js";
import { captureMenuFrame, comparePictures } from "./pictures.js";
import { startScriptBlockProxy } from "./script-block-proxy.js";
import {
  isBounds,
  isLoopbackUrl,
  isObject,
  isViewport,
  webdriver,
} from "./webdriver.js";
import type { Session } from "./webdriver.js";

type Target = "local" | "safari" | "firefox" | "edge" | "chrome";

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
const macPlatform = /^mac(?:os| os x)?(?:\s|$)/iu;

const requestedCapabilities = (target: Target): Record<string, unknown> => {
  const options = capabilitiesFrom(target);
  if (target === "local") {
    return { browserName: "chrome", ...options };
  }
  if (target === "safari") {
    return { ...options, browserName: "safari", platformName: "mac" };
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

const readMenu = async (session: Session) => {
  const state = await session.evaluate(measureMenu, compactViewport, null);
  if (
    !isObject(state) ||
    !isBounds(state.popup) ||
    !isBounds(state.trigger) ||
    typeof state.scrollTop !== "number" ||
    typeof state.gutter !== "number"
  ) {
    throw new Error("Invalid Menu measurements.");
  }
  const { popup, trigger, scrollTop, gutter } = state;
  return { popup, trigger, scrollTop, gutter };
};

const openMenu = async (
  session: Session,
  proxy: URL,
  framework: Framework,
  direction: (typeof directions)[number]
) => {
  const hostUrl = new URL("__viewport__", proxy);
  hostUrl.searchParams.set("width", String(compactViewport.width));
  hostUrl.searchParams.set("height", String(compactViewport.height));
  hostUrl.searchParams.set(
    "src",
    `/cases/menu/${framework}?case=edge&open=true&dir=${direction}`
  );
  await session.navigate(hostUrl);
  const start = await readMenu(session);
  const { popup } = start;
  const x = Math.round(popup.left + popup.width / 2);
  const y = Math.round(popup.top + popup.height / 2);
  return { start, x, y };
};

const captureMenuScrollbar = async (session: Session, proxy: URL) => {
  const { start, x, y } = await openMenu(session, proxy, "svelte", "ltr");
  const capture = async (
    phase: "before" | "first" | "idle",
    state: typeof start
  ) => {
    const time = performance.now();
    const size = await captureMenuFrame(session, phase);
    return { phase, time, size, state };
  };
  const before = await capture("before", start);
  const gesture = performance.now();
  await session.scroll(x, y, compactViewport.height, 1);
  const first = await capture("first", await readMenu(session));
  await session.scroll(x, y, compactViewport.height, 3);
  await delay(2000);
  const idle = await capture("idle", await readMenu(session));
  for (const { phase, time, size, state } of [before, first, idle]) {
    console.info(
      `Menu svelte ltr ${phase} at ${Math.round(time - gesture)} ms from wheel request, scrollTop ${state.scrollTop}, popup ${state.popup.width}x${state.popup.height}, gutter ${state.gutter} CSS px, PNG ${size}`
    );
  }
};

const runMenuChecks = async (
  session: Session,
  fixture: URL,
  requireNoAnchor: boolean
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
        // One session has one active fixture document at a time.
        // oxlint-disable-next-line eslint/no-await-in-loop
        const { start, x, y } = await openMenu(
          session,
          proxy.url,
          framework,
          direction
        );
        // oxlint-disable-next-line eslint/no-await-in-loop
        await session.scroll(x, y, compactViewport.height);
        // oxlint-disable-next-line eslint/no-await-in-loop
        const menu = await session.evaluate(
          checkMenuFallback,
          {
            direction,
            start,
            expectedViewport: compactViewport,
            requireNoAnchor,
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
          `${framework} initially open edge Menu without scripts via wheel in ${direction} (${menu.viewport.width}x${menu.viewport.height}, CSS anchor positioning with anchor-scope ${menu.anchorSupported ? "supported" : "unavailable"})`,
          menu.failures
        );
      }
    }
    await captureMenuScrollbar(session, proxy.url);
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
      target !== "chrome" &&
      target !== "local")
  ) {
    throw new Error(
      "Usage: pnpm conformance:cloud [local|safari|firefox|edge|chrome]"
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
        for (const framework of frameworks) {
          // One session has one active fixture document at a time.
          // oxlint-disable-next-line eslint/no-await-in-loop
          await runFramework(session, fixture, framework, floor);
        }
        await runMenuChecks(session, fixture, requireNoAnchor);
        await comparePictures(session, fixture, logCheck);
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
