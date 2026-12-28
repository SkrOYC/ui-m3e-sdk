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

// oxlint-disable eslint/class-methods-use-this, eslint/max-classes-per-file, typescript/parameter-properties, vitest/expect-expect, vitest/max-expects, vitest/no-standalone-expect

import type { Part } from "@ui-sdk/core";
import { menu } from "@ui-sdk/core/menu";
import { partAttrs } from "@ui-sdk/core/testing";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

const environment = (name: string): string | undefined => {
  const value = globalThis.process?.env?.[name];
  return value === undefined || value === "" ? undefined : value;
};

const seedFor = (fallback: number): number => {
  const raw = environment("FC_SEED");
  if (raw === undefined) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

const optionsFor = (seed: number, numRuns: number) => {
  const path = environment("FC_PATH");
  return {
    numRuns,
    seed: seedFor(seed),
    ...(path === undefined ? {} : { path }),
  };
};

type MenuReason =
  | "back"
  | "escape-key"
  | "imperative"
  | "outside-press"
  | "trigger-press";
type CheckboxKey = "details" | "preview";
type RadioValue = "grid" | "list";

const entryKeys = ["rename", "archive", "restore"] as const;
const actionValues = ["rename", "archive"] as const;
const checkboxKeys = ["preview", "details"] as const;
const radioValues = ["list", "grid"] as const;
const highlightKeys = [...entryKeys, null] as const;

interface MenuEvent {
  readonly checked: boolean | undefined;
  readonly group: string | undefined;
  readonly kind:
    | "action"
    | "checked"
    | "dismiss-attempt"
    | "open-change"
    | "value";
  readonly open: boolean | null;
  readonly reason: string;
  readonly value: string | undefined;
}

interface MenuSnapshot {
  readonly highlighted: string | null;
  readonly mounted: boolean;
  readonly open: boolean;
}

interface FakeMenuEntry {
  readonly attrs: Map<string, string>;
  readonly compareDocumentPosition: (other: FakeMenuEntry) => number;
  readonly focus: () => void;
  readonly isConnected: boolean;
  readonly order: number;
  readonly removeAttribute: (name: string) => void;
  readonly scrollIntoView: () => void;
  readonly setAttribute: (name: string, value: string) => void;
}

const isPart = (value: unknown): value is Part =>
  typeof value === "object" && value !== null && "slot" in value;

interface MenuHarness {
  readonly action: (value: string) => void;
  readonly checkboxValue: (value: CheckboxKey) => boolean;
  readonly close: (reason: MenuReason) => boolean;
  readonly contentAttrs: () => Readonly<Record<string, string | undefined>>;
  readonly dispose: () => void;
  readonly events: MenuEvent[];
  readonly highlight: (key: string | null) => void;
  readonly markerFor: (key: string) => string | undefined;
  readonly radioValue: () => string | null;
  readonly setCheckbox: (value: CheckboxKey) => boolean;
  readonly setDismissible: (dismissible: boolean) => void;
  readonly setOpen: (open: boolean, reason: MenuReason) => boolean;
  readonly setRadio: (value: RadioValue) => boolean;
  readonly snapshot: () => MenuSnapshot;
  readonly toggle: (reason: MenuReason) => boolean;
  readonly triggerAttrs: () => Readonly<Record<string, string | undefined>>;
}

const createMenuHarness = (): MenuHarness => {
  const events: MenuEvent[] = [];
  const shared = { dismissible: true };
  const elementByKey = new Map<string, FakeMenuEntry>();
  const onDismissAttempt = (details: { readonly reason: string }): void => {
    events.push({
      checked: undefined,
      group: undefined,
      kind: "dismiss-attempt",
      open: null,
      reason: details.reason,
      value: undefined,
    });
  };
  const onOpenChange = (
    open: boolean,
    details: { readonly reason: string }
  ): void => {
    events.push({
      checked: undefined,
      group: undefined,
      kind: "open-change",
      open,
      reason: details.reason,
      value: undefined,
    });
  };
  const onAction = (value: string): void => {
    events.push({
      checked: undefined,
      group: undefined,
      kind: "action",
      open: null,
      reason: "item-press",
      value,
    });
  };
  const onCheckedChange = (
    checked: boolean,
    details: { readonly reason: string; readonly value: string }
  ): void => {
    events.push({
      checked,
      group: undefined,
      kind: "checked",
      open: null,
      reason: details.reason,
      value: details.value,
    });
  };
  const onValueChange = (
    value: string,
    details: { readonly group: string; readonly reason: string }
  ): void => {
    events.push({
      checked: undefined,
      group: details.group,
      kind: "value",
      open: null,
      reason: details.reason,
      value,
    });
  };
  const baseOptions = {
    id: "menu-model",
    onAction,
    onCheckedChange,
    onDismissAttempt,
    onOpenChange,
    onValueChange,
  };
  const options = () => ({
    ...baseOptions,
    dismissible: shared.dismissible,
  });
  const instance = menu(options());

  for (const [order, key] of entryKeys.entries()) {
    const element: FakeMenuEntry = {
      attrs: new Map(),
      compareDocumentPosition: (other) => (other.order > order ? 4 : 2),
      focus: () => {},
      isConnected: true,
      order,
      removeAttribute: (name) => {
        element.attrs.delete(name);
      },
      scrollIntoView: () => {},
      setAttribute: (name, value) => {
        element.attrs.set(name, value);
      },
    };

    elementByKey.set(key, element);
    const register = instance.api.internal.register.bind(instance.api.internal);

    Reflect.apply(register, undefined, [
      element,
      {
        activate: () => {
          instance.api.action(key);
        },
        disabled: () => false,
        key,
        kind: "item",
        label: () => key,
      },
    ]);
  }

  return {
    action: (value) => {
      instance.api.action(value);
    },
    checkboxValue: (value) => instance.api.checkboxValue({ value }),
    close: (reason) => instance.api.close({ reason }),
    contentAttrs: () => {
      const candidate: unknown = instance.part("content", {
        keepMounted: true,
      });
      if (!isPart(candidate)) {
        throw new TypeError("expected menu content part");
      }
      return partAttrs(candidate);
    },
    dispose: () => {
      instance.destroy();
    },
    events,
    highlight: (key) => {
      instance.api.internal.highlight(key, { focus: false });
    },
    markerFor: (key) => elementByKey.get(key)?.attrs.get("data-highlighted"),
    radioValue: () => instance.api.radioValue("layout"),
    setCheckbox: (value) => instance.api.setCheckbox({ value }),
    setDismissible: (dismissible) => {
      shared.dismissible = dismissible;
      instance.setOptions(options());
    },
    setOpen: (open, reason) => instance.api.setOpen(open, { reason }),
    setRadio: (value) => instance.api.setRadio("layout", value),
    snapshot: () => {
      const state = instance.get();

      return {
        highlighted: state.highlighted,
        mounted: state.mounted,
        open: state.open,
      };
    },
    toggle: (reason) => instance.api.toggle({ reason }),
    triggerAttrs: () => {
      const candidate: unknown = instance.part("trigger");
      if (!isPart(candidate)) {
        throw new TypeError("expected menu trigger part");
      }
      return partAttrs(candidate);
    },
  };
};

interface MenuModel {
  checkboxes: Record<CheckboxKey, boolean>;
  dismissible: boolean;
  events: MenuEvent[];
  highlighted: string | null;
  open: boolean;
  radio: string | null;
}

const createMenuModel = (): MenuModel => ({
  checkboxes: { details: false, preview: false },
  dismissible: true,
  events: [],
  highlighted: null,
  open: false,
  radio: null,
});

const assertMenu = (model: MenuModel, real: MenuHarness): void => {
  const snapshot = real.snapshot();

  expect(snapshot.open).toBe(model.open);
  expect(snapshot.highlighted).toBe(model.highlighted);
  expect(snapshot.mounted).toBe(model.open);
  expect(real.events).toStrictEqual(model.events);

  for (const key of checkboxKeys) {
    expect(real.checkboxValue(key)).toBe(model.checkboxes[key]);
  }

  expect(real.radioValue()).toBe(model.radio);

  for (const key of entryKeys) {
    expect(real.markerFor(key)).toBe(
      model.highlighted === key ? "" : undefined
    );
  }

  const contentAttrs = real.contentAttrs();

  expect(contentAttrs["data-open"]).toBe(model.open ? "" : undefined);
  expect(contentAttrs["data-closed"]).toBe(model.open ? undefined : "");
  expect(contentAttrs.hidden).toBe(model.open ? undefined : "");
  expect(contentAttrs.role).toBe("menu");

  const triggerAttrs = real.triggerAttrs();

  expect(triggerAttrs["aria-expanded"]).toBe(String(model.open));
  expect(triggerAttrs["aria-controls"]).toBe(
    model.open ? "menu-model-content" : undefined
  );
  expect(triggerAttrs["aria-haspopup"]).toBe("menu");
  expect(triggerAttrs["data-open"]).toBe(model.open ? "" : undefined);
  expect(triggerAttrs["data-closed"]).toBe(model.open ? undefined : "");
};

const openEvent = (open: boolean, reason: string): MenuEvent => ({
  checked: undefined,
  group: undefined,
  kind: "open-change",
  open,
  reason,
  value: undefined,
});

class OpenMenuCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly reason: MenuReason) {}

  public check(model: Readonly<MenuModel>): boolean {
    return !model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    expect(real.setOpen(true, this.reason)).toBeTruthy();
    model.open = true;
    model.highlighted = null;
    model.events.push(openEvent(true, this.reason));
    assertMenu(model, real);
  }

  public toString(): string {
    return `OpenMenu(${this.reason})`;
  }
}

class DismissMenuCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly reason: MenuReason) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    const changed = real.close(this.reason);

    if (model.dismissible) {
      expect(changed).toBeTruthy();
      model.open = false;
      model.highlighted = null;
      model.events.push(openEvent(false, this.reason));
    } else {
      expect(changed).toBeFalsy();
      model.events.push({
        checked: undefined,
        group: undefined,
        kind: "dismiss-attempt",
        open: null,
        reason: this.reason,
        value: undefined,
      });
    }

    assertMenu(model, real);
  }

  public toString(): string {
    return `DismissMenu(${this.reason})`;
  }
}

class CloseMenuImperativeCommand implements fc.Command<MenuModel, MenuHarness> {
  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    expect(real.close("imperative")).toBeTruthy();
    model.open = false;
    model.highlighted = null;
    model.events.push(openEvent(false, "imperative"));
    assertMenu(model, real);
  }

  public toString(): string {
    return "CloseMenuImperative";
  }
}

class ToggleMenuCommand implements fc.Command<MenuModel, MenuHarness> {
  public check(): boolean {
    return true;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    const wasOpen = model.open;

    expect(real.toggle("imperative")).toBeTruthy();

    if (wasOpen) {
      model.open = false;
      model.highlighted = null;
      model.events.push(openEvent(false, "imperative"));
    } else {
      model.open = true;
      model.highlighted = null;
      model.events.push(openEvent(true, "imperative"));
    }

    assertMenu(model, real);
  }

  public toString(): string {
    return "ToggleMenu";
  }
}

class ActionCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly value: string) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    real.action(this.value);
    model.events.push({
      checked: undefined,
      group: undefined,
      kind: "action",
      open: null,
      reason: "item-press",
      value: this.value,
    });
    model.open = false;
    model.highlighted = null;
    model.events.push(openEvent(false, "item-press"));
    assertMenu(model, real);
  }

  public toString(): string {
    return `Action(${this.value})`;
  }
}

class ToggleCheckboxCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly value: CheckboxKey) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    const next = !model.checkboxes[this.value];

    expect(real.setCheckbox(this.value)).toBeTruthy();
    model.checkboxes[this.value] = next;
    model.events.push({
      checked: next,
      group: undefined,
      kind: "checked",
      open: null,
      reason: "item-press",
      value: this.value,
    });
    assertMenu(model, real);
  }

  public toString(): string {
    return `ToggleCheckbox(${this.value})`;
  }
}

class SelectRadioCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly value: RadioValue) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    const changed = real.setRadio(this.value);

    if (model.radio === this.value) {
      expect(changed).toBeFalsy();
    } else {
      expect(changed).toBeTruthy();
      model.radio = this.value;
      model.events.push({
        checked: undefined,
        group: "layout",
        kind: "value",
        open: null,
        reason: "item-press",
        value: this.value,
      });
    }

    assertMenu(model, real);
  }

  public toString(): string {
    return `SelectRadio(${this.value})`;
  }
}

class HighlightCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly key: string | null) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.open;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    real.highlight(this.key);
    model.highlighted = this.key;
    assertMenu(model, real);
  }

  public toString(): string {
    return `Highlight(${String(this.key)})`;
  }
}

class SetMenuDismissibleCommand implements fc.Command<MenuModel, MenuHarness> {
  public constructor(private readonly value: boolean) {}

  public check(model: Readonly<MenuModel>): boolean {
    return model.dismissible !== this.value;
  }

  public run(model: MenuModel, real: MenuHarness): void {
    real.setDismissible(this.value);
    model.dismissible = this.value;
    assertMenu(model, real);
  }

  public toString(): string {
    return `SetMenuDismissible(${String(this.value)})`;
  }
}

describe("menu state-machine model", () => {
  it("matches the open, move, select, and dismiss reference model", async () => {
    const commandArbitrary: readonly fc.Arbitrary<
      fc.Command<MenuModel, MenuHarness>
    >[] = [
      fc
        .constantFrom<MenuReason>("imperative", "trigger-press")
        .map((reason) => new OpenMenuCommand(reason)),
      fc
        .constantFrom<MenuReason>("back", "escape-key", "outside-press")
        .map((reason) => new DismissMenuCommand(reason)),
      fc.constant(new CloseMenuImperativeCommand()),
      fc.constant(new ToggleMenuCommand()),
      fc.constantFrom(...actionValues).map((value) => new ActionCommand(value)),
      fc
        .constantFrom(...checkboxKeys)
        .map((value) => new ToggleCheckboxCommand(value)),
      fc
        .constantFrom(...radioValues)
        .map((value) => new SelectRadioCommand(value)),
      fc.constantFrom(...highlightKeys).map((key) => new HighlightCommand(key)),
      fc.boolean().map((value) => new SetMenuDismissibleCommand(value)),
    ];

    await fc.assert(
      fc.property(
        fc.commands(commandArbitrary, { maxCommands: 24, size: "small" }),
        (commands) => {
          const real = createMenuHarness();

          try {
            fc.modelRun(
              () => ({
                model: createMenuModel(),
                real,
              }),
              commands
            );
          } finally {
            real.dispose();
          }
        }
      ),
      optionsFor(0x3e_17, 50)
    );
  });
});
