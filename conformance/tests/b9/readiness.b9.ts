/* oxlint-disable no-await-in-loop */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { roundMeasurement, summarize } from "./results.js";
import type {
  B9CaseResult,
  B9RunResult,
  CompositeInputSample,
  FrameCallbackOrderProof,
  FrameWindowSample,
  InputToEffectSample,
} from "./results.js";

const measuredIterations = 10;
const warmUpIterations = 1;
const loadingWindowMs = 1000;
const longFrameThresholdMs = 32;
const nominalFrameIntervalMs = 1000 / 60;
const measurementTimeoutMs = 5000;

type B9CaseId = B9CaseResult["id"];

const expectedCaseIds: readonly B9CaseId[] = [
  "button-press",
  "menu-open",
  "menu-move",
  "menu-select",
  "menu-open-move-select",
  "loading-indicator-motion",
];
const caseKey = (framework: Framework, id: B9CaseId): string =>
  `${framework}:${id}`;
const expectedCaseKeys = new Set(
  frameworks.flatMap((framework) =>
    expectedCaseIds.map((id) => caseKey(framework, id))
  )
);

type EffectKind = "button-press" | "menu-open" | "menu-move" | "menu-select";

interface MeasurementSpec {
  readonly token: string;
  readonly eventType: "keydown" | "pointerdown";
  readonly selector: string;
  readonly effectKind: EffectKind;
  readonly timeoutMs: number;
}

interface RawFrameWindow {
  readonly frameTimestampsMs: readonly number[];
  readonly animationName: string;
  readonly animationAdvancedMs: number;
}

interface FrameCallbackRecord {
  readonly callbackName: string;
  readonly registrationOrder: number;
  readonly registeredAtMs: number;
  executionOrder?: number;
  frameTimestampMs?: number;
}

declare global {
  interface Window {
    __b9Measurements?: Map<string, Promise<InputToEffectSample>>;
  }
}

const repositoryRoot = fileURLToPath(new URL("../../..", import.meta.url));
const outputPath = path.resolve(
  repositoryRoot,
  process.env.B9_OUTPUT ?? "reference/readiness/b9/latest-run.json"
);
const runLabel =
  process.env.B9_RUN_LABEL ??
  path.basename(outputPath, path.extname(outputPath));

const commandOutput = (command: string, args: readonly string[]): string =>
  execFileSync(command, [...args], {
    cwd: repositoryRoot,
    encoding: "utf-8",
    env: { ...process.env, LC_ALL: "C" },
  }).trim();

const cpuInfo = readFileSync("/proc/cpuinfo", "utf-8");
const cpuModel =
  /^model name\s*:\s*(?<model>.+)$/mu.exec(cpuInfo)?.groups?.model.trim() ??
  "unknown";
const loadAtStart = readFileSync("/proc/loadavg", "utf-8").trim();
const measuredAt = new Date().toISOString();
const revision = commandOutput("git", ["rev-parse", "HEAD"]);
const gitStatusShort = commandOutput("git", ["status", "--short"]);
const workingTreeContainedUncommittedHarness = gitStatusShort
  .split("\n")
  .some((line) => line.includes("conformance/tests/b9"));

const caseResults: B9CaseResult[] = [];
let browserName = "unknown";
let browserVersion = "unknown";
let measurementSequence = 0;
let collectionFailed = false;

test.describe.configure({ mode: "serial" });
test.setTimeout(180_000);

// Playwright requires the first hook argument to use object destructuring.
// oxlint-disable-next-line no-empty-pattern
test.afterEach(({}, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    collectionFailed = true;
  }
});

const installInputMeasurement = async (
  page: Page,
  spec: Omit<MeasurementSpec, "token">
): Promise<() => Promise<InputToEffectSample>> => {
  measurementSequence += 1;
  const token = `b9-${measurementSequence}`;
  await page.evaluate(
    (measurement) => {
      const measurements =
        window.__b9Measurements ??
        new Map<string, Promise<InputToEffectSample>>();
      window.__b9Measurements = measurements;
      const eventTarget =
        measurement.selector === "document"
          ? document
          : document.querySelector(measurement.selector);
      if (eventTarget === null) {
        throw new Error(`Missing measurement target ${measurement.selector}.`);
      }

      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const usedRadius = (element: Element): number => {
        const value = getComputedStyle(element).getPropertyValue(
          "border-start-start-radius"
        );
        const probe = element.ownerDocument.createElement("span");
        probe.style.position = "absolute";
        probe.style.insetInlineStart = "0";
        probe.style.inlineSize = value;
        element.append(probe);
        const radius = probe.getBoundingClientRect().width;
        probe.remove();
        return radius;
      };

      let buttonSurface: Element | null = null;
      let restRadius = 0;
      if (measurement.effectKind === "button-press") {
        const button = document.querySelector("#button-square-filled-small");
        if (!(button instanceof HTMLElement)) {
          throw new TypeError(
            "The Button measurement target is not an element."
          );
        }
        buttonSurface = button.querySelector('[data-ui-m3e="button-surface"]');
        if (buttonSurface === null) {
          throw new Error("Missing the measured Button surface.");
        }
        restRadius = usedRadius(buttonSurface);
      }

      let selectStartOpacity = 1;
      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const menuContent = (): HTMLElement | null =>
        document.querySelector<HTMLElement>('[data-ui-m3e="menu-content"]');
      if (measurement.effectKind === "menu-select") {
        const content = menuContent();
        selectStartOpacity =
          content === null ? 1 : Number(getComputedStyle(content).opacity);
      }

      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const archiveItem = (): HTMLElement | undefined =>
        [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
          (element) => element.textContent.includes("Archive")
        );

      const readButtonPress = (): { changed: boolean; detail: string } => {
        if (buttonSurface === null) {
          throw new Error("Missing the measured Button surface.");
        }
        const radius = usedRadius(buttonSurface);
        return {
          changed: Math.abs(radius - restRadius) >= 0.25,
          detail: `border-start-start-radius ${radius.toFixed(3)} px from rest ${restRadius.toFixed(3)} px`,
        };
      };
      const readMenuOpen = (): { changed: boolean; detail: string } => {
        const trigger = document.querySelector('[data-ui-m3e="menu-trigger"]');
        const content = menuContent();
        const visible = content?.checkVisibility() === true;
        const opacity =
          content === null ? 0 : Number(getComputedStyle(content).opacity);
        return {
          changed:
            trigger?.getAttribute("aria-expanded") === "true" &&
            visible &&
            opacity > 0,
          detail: `menu visible=${String(visible)} opacity=${content === null ? "missing" : getComputedStyle(content).opacity}`,
        };
      };
      const readMenuMove = (): { changed: boolean; detail: string } => {
        const archive = archiveItem();
        const highlighted = archive?.dataset.highlighted !== undefined;
        const focused = document.activeElement === archive;
        return {
          changed: highlighted && focused,
          detail: `Archive highlighted=${String(highlighted)} focused=${String(focused)}`,
        };
      };
      const readMenuSelect = (): { changed: boolean; detail: string } => {
        const fixture = document.querySelector<HTMLElement>(
          "[data-menu-fixture]"
        );
        const content = menuContent();
        const visible = content?.checkVisibility() === true;
        const opacity =
          content === null ? 0 : Number(getComputedStyle(content).opacity);
        const closing =
          !visible ||
          (Number.isFinite(opacity) && opacity < selectStartOpacity - 0.01);
        const action = fixture?.dataset.action === "archive";
        return {
          changed: action && closing,
          detail: `action=${fixture?.dataset.action ?? "missing"} visible=${String(visible)} opacity=${opacity.toFixed(3)}`,
        };
      };
      const effectReaders = {
        "button-press": readButtonPress,
        "menu-open": readMenuOpen,
        "menu-move": readMenuMove,
        "menu-select": readMenuSelect,
      };
      const readEffect = effectReaders[measurement.effectKind];

      let resolvePromise:
        | ((measurement: InputToEffectSample) => void)
        | undefined;
      let rejectPromise: ((error: Error) => void) | undefined;
      // The measurement settles in a later input or animation-frame callback.
      // oxlint-disable-next-line promise/avoid-new
      const promise = new Promise<InputToEffectSample>((resolve, reject) => {
        resolvePromise = resolve;
        rejectPromise = reject;
      });
      measurements.set(measurement.token, promise);
      let inputSeen = false;
      const useCapture = measurement.effectKind !== "button-press";
      let frameCallbacks: Map<number, FrameCallbackRecord> | undefined;
      let lastFrameCallbackHandle: number | undefined;
      let restoreFrameCallbacks: (() => void) | undefined;

      if (measurement.effectKind === "button-press") {
        const originalRequestAnimationFrame = window.requestAnimationFrame;
        const records = new Map<number, FrameCallbackRecord>();
        let nextRegistrationOrder = 0;
        let nextExecutionOrder = 0;
        const patchedRequestAnimationFrame = (
          runFrame: FrameRequestCallback
        ): number => {
          nextRegistrationOrder += 1;
          const record: FrameCallbackRecord = {
            callbackName: runFrame.name,
            registrationOrder: nextRegistrationOrder,
            registeredAtMs: performance.now(),
          };
          const handle = originalRequestAnimationFrame.call(
            window,
            (timestamp) => {
              nextExecutionOrder += 1;
              record.executionOrder = nextExecutionOrder;
              record.frameTimestampMs = timestamp;
              runFrame(timestamp);
            }
          );
          records.set(handle, record);
          lastFrameCallbackHandle = handle;
          return handle;
        };
        window.requestAnimationFrame = patchedRequestAnimationFrame;
        restoreFrameCallbacks = () => {
          if (window.requestAnimationFrame === patchedRequestAnimationFrame) {
            window.requestAnimationFrame = originalRequestAnimationFrame;
          }
        };
        frameCallbacks = records;
      }

      const cleanup = (): void => {
        window.clearTimeout(timeout);
        restoreFrameCallbacks?.();
        eventTarget.removeEventListener(measurement.eventType, inputListener, {
          capture: useCapture,
        });
      };
      const fail = (message: string): void => {
        cleanup();
        rejectPromise?.(new Error(message));
      };
      const inputListener = (event: Event): void => {
        inputSeen = true;
        const inputEventTimestampMs = event.timeStamp;
        const inputProcessingAtMs = performance.now();
        const componentFrameHandle = lastFrameCallbackHandle;
        const componentFrameRegistration =
          componentFrameHandle === undefined
            ? undefined
            : frameCallbacks?.get(componentFrameHandle);
        if (
          measurement.effectKind === "button-press" &&
          (componentFrameRegistration === undefined ||
            componentFrameRegistration.registeredAtMs < inputEventTimestampMs ||
            componentFrameRegistration.registeredAtMs > inputProcessingAtMs)
        ) {
          fail(
            "Could not identify the Button spring frame registration after the input."
          );
          return;
        }

        const observerFrameReference: { handle?: number } = {};
        let frameOrderProof: FrameCallbackOrderProof | undefined;
        let frameOrderChecked = false;
        const readFrame = (): void => {
          const effectFrameTimestampMs = performance.now();
          if (measurement.effectKind === "button-press" && !frameOrderChecked) {
            frameOrderChecked = true;
            const componentFrame =
              componentFrameHandle === undefined
                ? undefined
                : frameCallbacks?.get(componentFrameHandle);
            const observerFrame =
              observerFrameReference.handle === undefined
                ? undefined
                : frameCallbacks?.get(observerFrameReference.handle);
            if (
              componentFrame?.executionOrder === undefined ||
              componentFrame.frameTimestampMs === undefined ||
              observerFrame?.executionOrder === undefined ||
              observerFrame.frameTimestampMs === undefined
            ) {
              fail("Missing the Button first-frame callback order proof.");
              return;
            }
            frameOrderProof = {
              componentCallbackName: componentFrame.callbackName,
              componentRegistrationOrder: componentFrame.registrationOrder,
              componentExecutionOrder: componentFrame.executionOrder,
              componentFrameTimestampMs: componentFrame.frameTimestampMs,
              observerCallbackName: observerFrame.callbackName,
              observerRegistrationOrder: observerFrame.registrationOrder,
              observerExecutionOrder: observerFrame.executionOrder,
              observerFrameTimestampMs: observerFrame.frameTimestampMs,
            };
            if (
              Math.abs(
                frameOrderProof.componentFrameTimestampMs -
                  frameOrderProof.observerFrameTimestampMs
              ) > 0.001
            ) {
              fail(
                `The Button frame callbacks ran in different frames: component timestamp ${String(frameOrderProof.componentFrameTimestampMs)}, observer timestamp ${String(frameOrderProof.observerFrameTimestampMs)}.`
              );
              return;
            }
            if (
              frameOrderProof.componentRegistrationOrder >=
                frameOrderProof.observerRegistrationOrder ||
              frameOrderProof.componentExecutionOrder >=
                frameOrderProof.observerExecutionOrder
            ) {
              fail(
                `The Button frame order is invalid: component registration ${String(frameOrderProof.componentRegistrationOrder)} execution ${String(frameOrderProof.componentExecutionOrder)}, observer registration ${String(frameOrderProof.observerRegistrationOrder)} execution ${String(frameOrderProof.observerExecutionOrder)}.`
              );
              return;
            }
          }

          const observation = readEffect();
          if (observation.changed) {
            cleanup();
            resolvePromise?.({
              iteration: 0,
              inputEventTimestampMs,
              inputProcessingAtMs,
              inputDispatchLatencyMs:
                inputProcessingAtMs - inputEventTimestampMs,
              effectFrameTimestampMs,
              inputToEffectFrameMs:
                effectFrameTimestampMs - inputEventTimestampMs,
              effectDetail: observation.detail,
              ...(frameOrderProof === undefined
                ? {}
                : { frameCallbackOrder: frameOrderProof }),
            });
            return;
          }
          window.requestAnimationFrame(readFrame);
        };
        observerFrameReference.handle = window.requestAnimationFrame(readFrame);
      };
      const timeout = window.setTimeout(() => {
        fail(
          inputSeen
            ? `No ${measurement.effectKind} effect appeared.`
            : `No ${measurement.effectKind} input arrived.`
        );
      }, measurement.timeoutMs);
      eventTarget.addEventListener(measurement.eventType, inputListener, {
        capture: useCapture,
        once: true,
      });
    },
    { ...spec, token }
  );

  return async () => {
    const sample = await page.evaluate(async (measurementToken) => {
      const measurements = window.__b9Measurements;
      const promise = measurements?.get(measurementToken);
      if (promise === undefined) {
        throw new Error(`Missing measurement ${measurementToken}.`);
      }
      try {
        return await promise;
      } finally {
        measurements?.delete(measurementToken);
      }
    }, token);
    return {
      ...sample,
      inputEventTimestampMs: roundMeasurement(sample.inputEventTimestampMs),
      inputProcessingAtMs: roundMeasurement(sample.inputProcessingAtMs),
      inputDispatchLatencyMs: roundMeasurement(sample.inputDispatchLatencyMs),
      effectFrameTimestampMs: roundMeasurement(sample.effectFrameTimestampMs),
      inputToEffectFrameMs: roundMeasurement(sample.inputToEffectFrameMs),
    };
  };
};

const inputCase = (
  id: "button-press" | "menu-open" | "menu-move" | "menu-select",
  framework: Framework,
  workload: string,
  input: string,
  effect: string,
  samples: readonly InputToEffectSample[]
): B9CaseResult => ({
  type: "input-to-effect",
  id,
  framework,
  workload,
  input,
  effect,
  measuredIterations,
  samples,
  inputToEffectFrameMs: summarize(
    samples.map((sample) => sample.inputToEffectFrameMs)
  ),
});

const measureButton = async (
  page: Page,
  framework: Framework
): Promise<void> => {
  await page.goto(`/fixtures/buttons-${framework}`);
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  const button = page.locator("#button-square-filled-small");
  const surface = button.locator('[data-ui-m3e="button-surface"]');
  await expect(button).toBeVisible();
  await button.hover();
  const restRadius = await surface.evaluate((element) => {
    const value = getComputedStyle(element).getPropertyValue(
      "border-start-start-radius"
    );
    const probe = element.ownerDocument.createElement("span");
    probe.style.position = "absolute";
    probe.style.insetInlineStart = "0";
    probe.style.inlineSize = value;
    element.append(probe);
    const radius = probe.getBoundingClientRect().width;
    probe.remove();
    return radius;
  });
  const samples: InputToEffectSample[] = [];

  for (let iteration = 0; iteration <= measuredIterations; iteration += 1) {
    await button.hover();
    const startedSettled = await button.evaluate(
      (element) => !Object.hasOwn(element.dataset, "uiM3ePressMotion")
    );
    if (!startedSettled) {
      throw new Error("A measured Button press did not start settled.");
    }
    const finish = await installInputMeasurement(page, {
      eventType: "pointerdown",
      selector: "#button-square-filled-small",
      effectKind: "button-press",
      timeoutMs: measurementTimeoutMs,
    });
    await page.mouse.down();
    const measured = await finish();
    await page.mouse.up();
    await page.waitForFunction(
      (rest) => {
        const control = document.querySelector("#button-square-filled-small");
        if (
          !(control instanceof HTMLElement) ||
          Object.hasOwn(control.dataset, "uiM3ePressMotion")
        ) {
          return false;
        }
        const face = control.querySelector('[data-ui-m3e="button-surface"]');
        if (face === null) {
          return false;
        }
        const value = getComputedStyle(face).getPropertyValue(
          "border-start-start-radius"
        );
        const probe = face.ownerDocument.createElement("span");
        probe.style.position = "absolute";
        probe.style.insetInlineStart = "0";
        probe.style.inlineSize = value;
        face.append(probe);
        const radius = probe.getBoundingClientRect().width;
        probe.remove();
        return Math.abs(radius - rest) < 0.1;
      },
      restRadius,
      { timeout: measurementTimeoutMs }
    );
    if (iteration > 0) {
      samples.push({ ...measured, iteration, startedSettled });
    }
  }

  caseResults.push(
    inputCase(
      "button-press",
      framework,
      `Button pilot /fixtures/buttons-${framework}: small square filled Button #button-square-filled-small under the pointer`,
      "pointerdown with the primary mouse button; release after the first effect frame",
      "first animation frame whose computed border-start-start-radius differs from rest by at least 0.25 CSS px",
      samples
    )
  );
};

const clearMenuAction = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    const fixture = document.querySelector<HTMLElement>("[data-menu-fixture]");
    if (fixture === null) {
      throw new Error("Missing Menu fixture.");
    }
    delete fixture.dataset.action;
  });
};

const measureMenu = async (page: Page, framework: Framework): Promise<void> => {
  await page.goto(`/cases/menu/${framework}`);
  const fixture = page.locator("[data-menu-fixture]");
  const trigger = page.locator('[data-ui-m3e="menu-trigger"]');
  const popup = page.locator('[data-ui-m3e="menu-content"]');
  await expect(fixture).toHaveAttribute("data-ready", "");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  const openSamples: InputToEffectSample[] = [];
  const moveSamples: InputToEffectSample[] = [];
  const selectSamples: InputToEffectSample[] = [];

  for (let iteration = 0; iteration <= measuredIterations; iteration += 1) {
    await clearMenuAction(page);
    const finishOpen = await installInputMeasurement(page, {
      eventType: "keydown",
      selector: '[data-ui-m3e="menu-trigger"]',
      effectKind: "menu-open",
      timeoutMs: measurementTimeoutMs,
    });
    await trigger.press("ArrowDown");
    const openSample = await finishOpen();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("opacity", "1");

    const finishMove = await installInputMeasurement(page, {
      eventType: "keydown",
      selector: "document",
      effectKind: "menu-move",
      timeoutMs: measurementTimeoutMs,
    });
    await page.keyboard.press("ArrowDown");
    const moveSample = await finishMove();

    const finishSelect = await installInputMeasurement(page, {
      eventType: "keydown",
      selector: "document",
      effectKind: "menu-select",
      timeoutMs: measurementTimeoutMs,
    });
    await page.keyboard.press("Enter");
    const selectSample = await finishSelect();
    await expect(popup).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    if (iteration > 0) {
      openSamples.push({ ...openSample, iteration });
      moveSamples.push({ ...moveSample, iteration });
      selectSamples.push({ ...selectSample, iteration });
    }
  }

  const workload = `Menu case /cases/menu/${framework}: open the File actions menu, move from Rename to Archive, select Archive`;
  caseResults.push(
    inputCase(
      "menu-open",
      framework,
      workload,
      "keydown ArrowDown on the closed trigger",
      "first animation frame where the trigger is expanded, the menu content is visible, and its opacity is greater than zero",
      openSamples
    ),
    inputCase(
      "menu-move",
      framework,
      workload,
      "keydown ArrowDown while Rename is highlighted",
      "first animation frame where Archive is focused and has data-highlighted",
      moveSamples
    ),
    inputCase(
      "menu-select",
      framework,
      workload,
      "keydown Enter on Archive",
      "first animation frame after the fixture records the archive action when the menu is hidden or its opacity has decreased by at least 0.01",
      selectSamples
    )
  );

  const compositeSamples: CompositeInputSample[] = openSamples.map(
    (openSample, index) => {
      const moveSample = moveSamples[index];
      const selectSample = selectSamples[index];
      if (moveSample === undefined || selectSample === undefined) {
        throw new Error("Missing a composed Menu measurement step.");
      }
      const steps = [
        openSample.inputToEffectFrameMs,
        moveSample.inputToEffectFrameMs,
        selectSample.inputToEffectFrameMs,
      ] as const;
      return {
        iteration: openSample.iteration,
        stepInputToEffectMs: steps,
        stepLatencySumMs: roundMeasurement(steps[0] + steps[1] + steps[2]),
        openInputToSelectionEffectMs: roundMeasurement(
          selectSample.effectFrameTimestampMs - openSample.inputEventTimestampMs
        ),
      };
    }
  );
  caseResults.push({
    type: "composed-input",
    id: "menu-open-move-select",
    framework,
    workload,
    measuredIterations,
    samples: compositeSamples,
    stepLatencySumMs: summarize(
      compositeSamples.map((sample) => sample.stepLatencySumMs)
    ),
    openInputToSelectionEffectMs: summarize(
      compositeSamples.map((sample) => sample.openInputToSelectionEffectMs)
    ),
  });
};

const measureFrameWindow = async (page: Page): Promise<RawFrameWindow> =>
  await page.evaluate(async (windowMs) => {
    const shape = document.querySelector(
      '[data-ui-m3e="loading-indicator-shape"]'
    );
    if (!(shape instanceof Element)) {
      throw new TypeError("Missing the Loading Indicator shape.");
    }
    const animation = shape
      .getAnimations()
      .find(
        (item) =>
          item instanceof CSSAnimation &&
          item.animationName.includes("ui-m3e-loading-indicator")
      );
    if (animation === undefined) {
      throw new Error("Missing the Loading Indicator CSS animation.");
    }
    const startTime = animation.currentTime;
    if (typeof startTime !== "number") {
      throw new TypeError("The Loading Indicator animation is not active.");
    }
    // Frame timestamps arrive only through later animation-frame callbacks.
    // oxlint-disable-next-line promise/avoid-new
    return await new Promise<RawFrameWindow>((resolve, reject) => {
      const frameTimestampsMs: number[] = [];
      let firstTimestamp: number | undefined;
      const readFrame = (timestamp: number): void => {
        firstTimestamp ??= timestamp;
        frameTimestampsMs.push(timestamp);
        if (timestamp - firstTimestamp >= windowMs) {
          const endTime = animation.currentTime;
          if (typeof endTime !== "number") {
            reject(new TypeError("The Loading Indicator animation stopped."));
            return;
          }
          resolve({
            frameTimestampsMs,
            animationName:
              animation instanceof CSSAnimation
                ? animation.animationName
                : "unknown",
            animationAdvancedMs: endTime - startTime,
          });
          return;
        }
        window.requestAnimationFrame(readFrame);
      };
      window.requestAnimationFrame(readFrame);
    });
  }, loadingWindowMs);

const frameWindowSample = (
  raw: RawFrameWindow,
  iteration: number
): FrameWindowSample => {
  const intervals: number[] = [];
  for (let index = 1; index < raw.frameTimestampsMs.length; index += 1) {
    const current = raw.frameTimestampsMs[index];
    const previous = raw.frameTimestampsMs[index - 1];
    if (current !== undefined && previous !== undefined) {
      intervals.push(roundMeasurement(current - previous));
    }
  }
  const longFrameCount = intervals.filter(
    (interval) => interval >= longFrameThresholdMs
  ).length;
  const estimatedMissedFramesAt60Hz = intervals.reduce(
    (missed, interval) =>
      missed + Math.max(0, Math.round(interval / nominalFrameIntervalMs) - 1),
    0
  );
  return {
    iteration,
    frameCount: raw.frameTimestampsMs.length,
    intervalCount: intervals.length,
    intervalMs: summarize(intervals),
    longFrameCount,
    estimatedMissedFramesAt60Hz,
    animationName: raw.animationName,
    animationAdvancedMs: roundMeasurement(raw.animationAdvancedMs),
    intervalsMs: intervals,
  };
};

const measureLoading = async (
  page: Page,
  framework: Framework
): Promise<void> => {
  await page.goto(`/cases/loading-indicator/${framework}`);
  await expect(page.locator("[data-loading-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  const samples: FrameWindowSample[] = [];
  for (let iteration = 0; iteration <= measuredIterations; iteration += 1) {
    const raw = await measureFrameWindow(page);
    if (raw.animationAdvancedMs <= 0) {
      throw new Error("The Loading Indicator animation did not advance.");
    }
    if (iteration > 0) {
      samples.push(frameWindowSample(raw, iteration));
    }
  }
  const intervals = samples.flatMap((sample) => sample.intervalsMs);
  caseResults.push({
    type: "sustained-motion",
    id: "loading-indicator-motion",
    framework,
    workload: `Loading Indicator case /cases/loading-indicator/${framework}: indeterminate uncontained indicator animation already running`,
    measuredIterations,
    windowMs: loadingWindowMs,
    longFrameThresholdMs,
    totalFrameCount: samples.reduce(
      (frames, sample) => frames + sample.frameCount,
      0
    ),
    frameCountPerWindow: summarize(samples.map((sample) => sample.frameCount)),
    intervalCountPerWindow: summarize(
      samples.map((sample) => sample.intervalCount)
    ),
    intervalMs: summarize(intervals),
    totalLongFrames: samples.reduce(
      (frames, sample) => frames + sample.longFrameCount,
      0
    ),
    totalIntervals: intervals.length,
    estimatedMissedFramesAt60Hz: samples.reduce(
      (frames, sample) => frames + sample.estimatedMissedFramesAt60Hz,
      0
    ),
    samples,
  });
};

const defineFrameworkMeasurements = (framework: Framework): void => {
  test(`${framework} B9 reference measurements`, async ({ browser, page }) => {
    browserName = browser.browserType().name();
    browserVersion = browser.version();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await measureButton(page, framework);
    await measureMenu(page, framework);
    await measureLoading(page, framework);
  });
};

for (const framework of frameworks) {
  defineFrameworkMeasurements(framework);
}

test.afterAll(async () => {
  const result: B9RunResult = {
    schemaVersion: 1,
    runLabel,
    revision,
    measuredAt,
    workingTreeContainedUncommittedHarness,
    gitStatusShort,
    host: {
      cpuModel,
      logicalProcessors: Number(commandOutput("nproc", [])),
      memoryFreeH: commandOutput("free", ["-h"]),
      kernel: commandOutput("uname", ["-r"]),
      os: commandOutput("uname", ["-s"]),
    },
    loadAverage: {
      start: loadAtStart,
      end: readFileSync("/proc/loadavg", "utf-8").trim(),
    },
    browser: {
      name: browserName,
      version: browserVersion,
    },
    configuration: {
      viewport: { width: 1000, height: 800 },
      reducedMotion: "no-preference",
      warmUpIterations,
      measuredIterations,
      loadingWindowMs,
      longFrameThresholdMs,
      inputEffectDefinition:
        "event.timeStamp of the input event to performance.now() at the start of the first requestAnimationFrame callback in which the declared effect predicate is true",
    },
    cases: caseResults,
  };

  const collectedCaseKeys = new Set<string>();
  const duplicateCaseKeys = new Set<string>();
  for (const resultCase of caseResults) {
    const key = caseKey(resultCase.framework, resultCase.id);
    if (collectedCaseKeys.has(key)) {
      duplicateCaseKeys.add(key);
    }
    collectedCaseKeys.add(key);
  }
  const missingCaseKeys = [...expectedCaseKeys].filter(
    (key) => !collectedCaseKeys.has(key)
  );
  const unexpectedCaseKeys = [...collectedCaseKeys].filter(
    (key) => !expectedCaseKeys.has(key)
  );
  const incompleteCaseKeys = caseResults
    .filter(
      (resultCase) =>
        resultCase.measuredIterations !== measuredIterations ||
        resultCase.samples.length !== measuredIterations
    )
    .map((resultCase) => caseKey(resultCase.framework, resultCase.id));
  const publicationBlockers = [
    collectionFailed ? "at least one measurement test failed" : undefined,
    missingCaseKeys.length > 0
      ? `missing cases: ${missingCaseKeys.join(", ")}`
      : undefined,
    unexpectedCaseKeys.length > 0
      ? `unexpected cases: ${unexpectedCaseKeys.join(", ")}`
      : undefined,
    duplicateCaseKeys.size > 0
      ? `duplicate cases: ${[...duplicateCaseKeys].join(", ")}`
      : undefined,
    incompleteCaseKeys.length > 0
      ? `incomplete cases: ${incompleteCaseKeys.join(", ")}`
      : undefined,
  ].filter((blocker) => blocker !== undefined);

  if (publicationBlockers.length > 0) {
    console.info(
      `B9 measurement artifact not written to ${outputPath}: ${publicationBlockers.join("; ")}.`
    );
    return;
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, "utf-8");
});
