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

const preparedControls = new WeakSet<HTMLButtonElement>();
let motionListening = false;
let smilSyncScheduled = false;

const reducedMotion = (): boolean => {
  const mode = document.documentElement.dataset.uiM3eMotion ?? "auto";
  if (mode === "reduced") {
    return true;
  }
  if (mode === "full") {
    return false;
  }
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
};

const syncSmil = (): void => {
  const paused = reducedMotion();
  for (const svg of document.querySelectorAll<SVGSVGElement>(
    '[data-ui-m3e="progress-indicator"] svg'
  )) {
    if (svg.querySelector("animate") === null) {
      continue;
    }
    if (paused) {
      svg.setCurrentTime(0);
      svg.pauseAnimations();
    } else {
      svg.unpauseAnimations();
    }
  }
};

const ensureMotionListener = (): void => {
  if (motionListening) {
    return;
  }
  motionListening = true;
  if (typeof matchMedia === "function") {
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
      "change",
      syncSmil
    );
  }
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(syncSmil);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-ui-m3e-motion"],
      attributes: true,
    });
  }
};

const outputOf = (root: ParentNode): HTMLOutputElement | null =>
  root.querySelector<HTMLOutputElement>("#progress-result") ??
  document.querySelector<HTMLOutputElement>("#progress-result");

const updateResult = (
  root: ParentNode,
  record: Readonly<Record<string, string>>
): void => {
  const output = outputOf(root);
  if (output === null) {
    return;
  }
  const count = Number(output.dataset.count ?? "0") + 1;
  output.dataset.count = String(count);
  for (const [key, value] of Object.entries(record)) {
    output.dataset[key] = value;
  }
  output.textContent = `${record.lastId ?? ""}: ${record.lastState ?? ""} ${record.lastValue ?? ""}%`;
};

const applyDeterminate = (
  root: HTMLElement,
  value: number,
  rootParent: ParentNode
): void => {
  root.dataset.state = "determinate";
  root.dataset.value = String(value);
  root.setAttribute("aria-valuemin", "0");
  root.setAttribute("aria-valuemax", "100");
  root.setAttribute("aria-valuenow", String(value));
  if (value >= 100) {
    root.dataset.complete = "true";
  } else {
    delete root.dataset.complete;
  }
  updateResult(rootParent, {
    lastId: root.dataset.progressId ?? "",
    lastState: "determinate",
    lastValue: String(value),
  });
};

const prepareControl = (control: HTMLButtonElement, root: ParentNode): void => {
  if (preparedControls.has(control)) {
    return;
  }
  preparedControls.add(control);
  control.addEventListener("click", () => {
    const targetId = control.dataset.progressTarget;
    if (targetId === undefined) {
      return;
    }
    const indicator = root.querySelector<HTMLElement>(
      `[data-progress-id="${targetId}"]`
    );
    if (indicator === null) {
      return;
    }
    const targetValue = Number(control.dataset.progressTargetValue ?? "0");
    const action = control.dataset.progressAction;
    if (action === "advance") {
      indicator.dataset.value = String(targetValue);
      indicator.setAttribute("aria-valuenow", String(targetValue));
      if (targetValue >= 100) {
        indicator.dataset.complete = "true";
      } else {
        delete indicator.dataset.complete;
      }
      updateResult(root, {
        lastId: indicator.dataset.progressId ?? "",
        lastState: indicator.dataset.state ?? "",
        lastValue: String(targetValue),
      });
      return;
    }
    applyDeterminate(indicator, targetValue, root);
  });
};

const prepareRoot = (root: ParentNode): void => {
  const indicators = new Set<HTMLElement>();
  if (
    root instanceof HTMLElement &&
    root.matches('[data-ui-m3e="progress-indicator"]')
  ) {
    indicators.add(root);
  }
  for (const indicator of root.querySelectorAll<HTMLElement>(
    '[data-ui-m3e="progress-indicator"]'
  )) {
    indicators.add(indicator);
  }
  for (const control of root.querySelectorAll<HTMLButtonElement>(
    "[data-progress-action]"
  )) {
    prepareControl(control, root);
  }
};

const scheduleInitialSmilSync = (): void => {
  if (document.readyState === "complete") {
    syncSmil();
    return;
  }
  if (smilSyncScheduled) {
    return;
  }
  smilSyncScheduled = true;
  window.addEventListener(
    "load",
    () => {
      smilSyncScheduled = false;
      syncSmil();
    },
    { once: true }
  );
};

export const attachProgressBehavior = (root: ParentNode): void => {
  ensureMotionListener();
  prepareRoot(root);
  scheduleInitialSmilSync();
};
