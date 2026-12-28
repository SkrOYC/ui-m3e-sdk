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

import {
  captureParity,
  checkAccessibility,
  checkForcedColors,
  checkParity,
  checkReducedMotion,
  checkRtl,
  checkServerEquivalence,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type {
  ForcedColorsCase,
  ParitySnapshot,
  ReleaseGateResult,
} from "@ui-m3e-sdk/testing";
import { hydrate, tick } from "svelte";

import { attachListBehavior } from "./behavior.js";
import Fixture from "./fixture.svelte";

declare global {
  interface Window {
    listFixture: {
      readonly accessibility: typeof checkAccessibility;
      readonly equivalence: () => ReleaseGateResult;
      readonly forcedColors: () => ReleaseGateResult;
      readonly parity: (
        snapshots: readonly ParitySnapshot[]
      ) => ReleaseGateResult;
      readonly reducedMotion: () => Promise<ReleaseGateResult>;
      readonly rtl: () => ReleaseGateResult;
      readonly snapshot: (name: string, tree: string) => ParitySnapshot;
      readonly touchTargets: () => ReleaseGateResult;
    };
  }
}

const target = document.querySelector<HTMLElement>("[data-list-fixture]");
if (target === null) {
  throw new Error("Missing List fixture.");
}
const serverMarkup = target.innerHTML;
const framework = target.dataset.listFixture;
if (framework === "react") {
  const { hydrateFixture } = await import("./react-client.js");
  await hydrateFixture(target);
} else if (framework === "web") {
  await import("./web.js");
} else {
  hydrate(Fixture, { target });
  await tick();
}

attachListBehavior(target);

interface ListActivation {
  readonly action: string;
  readonly item: string;
  readonly kind: string;
  readonly label: string;
  readonly selected: string;
}

// oxlint-disable-next-line complexity -- Nullish activation fallbacks are kept inline for the single click log.
const activationOf = (
  root: HTMLElement,
  eventTarget: Element
): ListActivation | undefined => {
  const action = eventTarget.closest<HTMLButtonElement>(
    'button[data-ui-m3e="list-action"]'
  );
  const primary =
    action === null
      ? eventTarget.closest<HTMLButtonElement>(
          'button[data-ui-m3e="list-item-primary"]'
        )
      : null;
  const itemButton =
    action === null && primary === null
      ? eventTarget.closest<HTMLButtonElement>(
          'button[data-ui-m3e="list-item"]'
        )
      : null;
  const owner = action ?? primary ?? itemButton;
  if (owner === null || !root.contains(owner)) {
    return undefined;
  }
  const item = owner.closest<HTMLElement>("[data-list-item-id]");
  let kind = "item";
  if (action !== null) {
    kind = "action";
  } else if (primary !== null) {
    kind = "primary";
  }
  const label =
    action?.getAttribute("aria-label") ??
    owner.querySelector('[data-ui-m3e="list-label"]')?.textContent?.trim() ??
    owner.getAttribute("aria-label") ??
    owner.textContent?.trim() ??
    "List item";
  return {
    action: action?.dataset.listActionId ?? owner.dataset.listActionId ?? "",
    item: item?.dataset.listItemId ?? owner.dataset.listItemId ?? "",
    kind,
    label,
    selected: itemButton?.getAttribute("aria-selected") ?? "",
  };
};

const output = target.querySelector<HTMLOutputElement>("#list-result");
if (output !== null) {
  target.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const record = activationOf(target, event.target);
    if (record === undefined) {
      return;
    }
    const count = Number(output.dataset.count ?? "0") + 1;
    output.dataset.count = String(count);
    output.dataset.lastKind = record.kind;
    output.dataset.lastLabel = record.label;
    output.dataset.lastAction = record.action;
    output.dataset.lastItem = record.item;
    output.dataset.lastSelected = record.selected;
    output.textContent = String(count);
  });
}

const forcedColors = (): ReleaseGateResult => {
  const samples: ForcedColorsCase[] = [];
  const sample = (
    id: string,
    name: string,
    systemColors: ForcedColorsCase["systemColors"]
  ): void => {
    const control = target.querySelector<HTMLElement>(
      `[data-list-item-id="${id}"]`
    );
    if (control !== null) {
      samples.push({ control, name, systemColors });
    }
  };
  sample("state-std-selected", "selected standard item", [
    { property: "background-color", value: "Highlight" },
    { property: "color", value: "HighlightText" },
  ]);
  sample("state-std-enabled", "unselected standard item", [
    { property: "background-color", value: "Canvas" },
    { property: "color", value: "CanvasText" },
  ]);
  sample("state-std-disabled-selected", "disabled selected item", [
    { property: "background-color", value: "GrayText" },
    { property: "color", value: "Canvas" },
  ]);
  return checkForcedColors(samples);
};

const touchTargets = (): ReleaseGateResult =>
  checkTouchTargets(
    [
      ...target.querySelectorAll<HTMLButtonElement>(
        'button[data-ui-m3e="list-item"], button[data-ui-m3e="list-item-primary"], button[data-ui-m3e="list-action"]'
      ),
    ].map((button) => ({
      control: button,
      name:
        button.getAttribute("aria-label") ??
        button
          .querySelector('[data-ui-m3e="list-label"]')
          ?.textContent?.trim() ??
        button.textContent?.trim() ??
        "List item",
    }))
  );

window.listFixture = {
  accessibility: checkAccessibility,
  equivalence: () => checkServerEquivalence(serverMarkup, target),
  forcedColors,
  parity: (snapshots) => checkParity(snapshots),
  reducedMotion: async () => {
    const control = target.querySelector<HTMLButtonElement>(
      '[data-list-item-id="action-profile"]'
    );
    if (control === null) {
      throw new Error("Missing List reduced motion control.");
    }
    try {
      return await checkReducedMotion({
        activate: () => {
          control.dispatchEvent(
            new PointerEvent("pointerdown", {
              bubbles: true,
              button: 0,
              pointerId: 1,
            })
          );
        },
        hasFeedback: () => Object.hasOwn(control.dataset, "uiM3ePressed"),
        maximumFadeMs: 200,
        root: control,
      });
    } finally {
      control.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 1,
        })
      );
    }
  },
  rtl: () => {
    const pairs = [
      ...target.querySelectorAll<HTMLElement>("[data-list-item-id]"),
    ].flatMap((item) => {
      const leading = item.querySelector<HTMLElement>(
        '[data-ui-m3e="list-leading"]'
      );
      const content = item.querySelector<HTMLElement>(
        '[data-ui-m3e="list-content"]'
      );
      const trailing = item.querySelector<HTMLElement>(
        '[data-ui-m3e="list-trailing"]'
      );
      const itemPairs: { readonly end: Element; readonly start: Element }[] =
        [];
      if (leading !== null && content !== null) {
        itemPairs.push({ end: content, start: leading });
      }
      if (trailing !== null && content !== null) {
        itemPairs.push({ end: trailing, start: content });
      }
      return itemPairs;
    });
    return checkRtl(pairs);
  },
  snapshot: (name, tree) => captureParity(name, target, tree),
  touchTargets,
};
target.dataset.ready = "";
