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
import { alertDialog, dialog } from "@ui-sdk/core/dialog";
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

type DialogVariant = "alert-dialog" | "dialog";
type DialogReason =
  | "back"
  | "close-press"
  | "escape-key"
  | "imperative"
  | "outside-press"
  | "trigger-press";

interface DialogEvent {
  readonly kind: "dismiss-attempt" | "open-change";
  readonly open: boolean | null;
  readonly reason: string;
  readonly returnValue: string | undefined;
}

interface DialogSnapshot {
  readonly modal: boolean | "trap-focus";
  readonly mounted: boolean;
  readonly open: boolean;
}

interface DialogShared {
  dismissible: boolean;
  focusCalls: number;
}

interface DialogHarness {
  readonly close: (reason: DialogReason, returnValue?: string) => boolean;
  readonly contentAttrs: () => Readonly<Record<string, string | undefined>>;
  readonly dispose: () => void;
  readonly events: DialogEvent[];
  readonly focusCalls: () => number;
  readonly focusTrigger: () => void;
  readonly isOpen: () => boolean;
  readonly setDismissible: (dismissible: boolean) => void;
  readonly setOpen: (open: boolean, reason: DialogReason) => boolean;
  readonly snapshot: () => DialogSnapshot;
  readonly toggle: (reason: DialogReason) => boolean;
  readonly triggerAttrs: () => Readonly<Record<string, string | undefined>>;
}

interface DialogInstanceShared {
  readonly api: { readonly focus: () => void };
  readonly destroy: () => void;
  readonly get: () => DialogSnapshot;
  readonly part: (slot: "content" | "trigger") => Part;
}

interface DialogActions {
  readonly close: (reason: DialogReason, returnValue?: string) => boolean;
  readonly setDismissible: (dismissible: boolean) => void;
  readonly setOpen: (open: boolean, reason: DialogReason) => boolean;
  readonly toggle: (reason: DialogReason) => boolean;
}

const createHarness = (
  instance: DialogInstanceShared,
  actions: DialogActions,
  events: DialogEvent[],
  shared: DialogShared
): DialogHarness => {
  const triggerPart = instance.part("trigger");

  Reflect.set(triggerPart, "el", {
    focus: () => {
      shared.focusCalls += 1;
    },
    isConnected: true,
  });

  return {
    ...actions,
    contentAttrs: () => partAttrs(instance.part("content")),
    dispose: () => {
      instance.destroy();
    },
    events,
    focusCalls: () => shared.focusCalls,
    focusTrigger: () => {
      instance.api.focus();
    },
    isOpen: () => instance.get().open,
    snapshot: () => instance.get(),
    triggerAttrs: () => partAttrs(instance.part("trigger")),
  };
};

const alertReason = (
  reason: DialogReason
): Exclude<DialogReason, "outside-press"> =>
  reason === "outside-press" ? "back" : reason;

const createDialogHarness = (variant: DialogVariant): DialogHarness => {
  const events: DialogEvent[] = [];
  const shared: DialogShared = { dismissible: true, focusCalls: 0 };
  const onDismissAttempt = (details: { readonly reason: string }): void => {
    events.push({
      kind: "dismiss-attempt",
      open: null,
      reason: details.reason,
      returnValue: undefined,
    });
  };
  const onOpenChange = (
    open: boolean,
    details: { readonly reason: string; readonly returnValue?: string }
  ): void => {
    events.push({
      kind: "open-change",
      open,
      reason: details.reason,
      returnValue: details.returnValue,
    });
  };
  const baseOptions = {
    id: "dialog-model",
    onDismissAttempt,
    onOpenChange,
  };
  const options = () => ({
    ...baseOptions,
    dismissible: shared.dismissible,
  });

  if (variant === "dialog") {
    const instance = dialog(options());

    return createHarness(
      instance,
      {
        close: (reason, returnValue) =>
          instance.api.close({ reason, returnValue }),
        setDismissible: (dismissible) => {
          shared.dismissible = dismissible;
          instance.setOptions(options());
        },
        setOpen: (open, reason) => instance.api.setOpen(open, { reason }),
        toggle: (reason) => instance.api.toggle({ reason }),
      },
      events,
      shared
    );
  }

  const instance = alertDialog(options());

  return createHarness(
    instance,
    {
      close: (reason, returnValue) =>
        instance.api.close({
          reason: alertReason(reason),
          returnValue,
        }),
      setDismissible: (dismissible) => {
        shared.dismissible = dismissible;
        instance.setOptions(options());
      },
      setOpen: (open, reason) =>
        instance.api.setOpen(open, { reason: alertReason(reason) }),
      toggle: (reason) => instance.api.toggle({ reason: alertReason(reason) }),
    },
    events,
    shared
  );
};

interface DialogModel {
  readonly variant: DialogVariant;
  open: boolean;
  dismissible: boolean;
  focus: "dialog" | "trigger";
  focusReturns: number;
  events: DialogEvent[];
}

const createDialogModel = (variant: DialogVariant): DialogModel => ({
  dismissible: true,
  events: [],
  focus: "trigger",
  focusReturns: 0,
  open: false,
  variant,
});

const assertDialog = (model: DialogModel, real: DialogHarness): void => {
  const snapshot = real.snapshot();

  expect(snapshot.open).toBe(model.open);
  expect(snapshot.mounted).toBe(model.open);
  expect(snapshot.modal).toBeTruthy();
  expect(real.isOpen()).toBe(model.open);
  expect(real.events).toStrictEqual(model.events);
  expect(real.focusCalls()).toBe(model.focusReturns);
  expect(model.focus).toBe(model.open ? "dialog" : "trigger");

  const triggerAttrs = real.triggerAttrs();

  expect(triggerAttrs["data-open"]).toBe(model.open ? "" : undefined);
  expect(triggerAttrs["data-closed"]).toBe(model.open ? undefined : "");
  expect(triggerAttrs["aria-controls"]).toBe(
    model.open ? "dialog-model-content" : undefined
  );
  expect(triggerAttrs["aria-haspopup"]).toBe("dialog");

  const contentAttrs = real.contentAttrs();
  const alert = model.variant === "alert-dialog";

  expect(contentAttrs["data-open"]).toBe(model.open ? "" : undefined);
  expect(contentAttrs["data-closed"]).toBe(model.open ? undefined : "");
  expect(contentAttrs.hidden).toBe(model.open ? undefined : "");
  expect(contentAttrs["aria-modal"]).toBe("true");
  expect(contentAttrs.role).toBe(alert ? "alertdialog" : "dialog");
  expect(contentAttrs["data-slot"]).toBe(
    alert ? "alert-dialog-content" : "dialog-content"
  );
};

const openEvent = (
  open: boolean,
  reason: string,
  returnValue?: string
): DialogEvent => ({
  kind: "open-change",
  open,
  reason,
  returnValue,
});

class OpenFromTriggerCommand implements fc.Command<DialogModel, DialogHarness> {
  public check(model: Readonly<DialogModel>): boolean {
    return !model.open;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    expect(real.setOpen(true, "trigger-press")).toBeTruthy();
    model.open = true;
    model.focus = "dialog";
    model.events.push(openEvent(true, "trigger-press"));
    assertDialog(model, real);
  }

  public toString(): string {
    return "OpenFromTrigger";
  }
}

class DismissCommand implements fc.Command<DialogModel, DialogHarness> {
  public constructor(private readonly reason: DialogReason) {}

  public check(model: Readonly<DialogModel>): boolean {
    return model.open;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    const changed = real.close(this.reason);

    if (model.dismissible) {
      expect(changed).toBeTruthy();
      model.open = false;
      model.focus = "trigger";
      model.events.push(openEvent(false, this.reason));
      real.focusTrigger();
      model.focusReturns += 1;
      expect(real.focusCalls()).toBe(model.focusReturns);
    } else {
      expect(changed).toBeFalsy();
      model.events.push({
        kind: "dismiss-attempt",
        open: null,
        reason: this.reason,
        returnValue: undefined,
      });
    }

    assertDialog(model, real);
  }

  public toString(): string {
    return `Dismiss(${this.reason})`;
  }
}

class CloseActionCommand implements fc.Command<DialogModel, DialogHarness> {
  public constructor(private readonly returnValue: string | undefined) {}

  public check(model: Readonly<DialogModel>): boolean {
    return model.open;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    expect(real.close("close-press", this.returnValue)).toBeTruthy();
    model.open = false;
    model.focus = "trigger";
    model.events.push(openEvent(false, "close-press", this.returnValue));
    real.focusTrigger();
    model.focusReturns += 1;
    expect(real.focusCalls()).toBe(model.focusReturns);
    assertDialog(model, real);
  }

  public toString(): string {
    return `CloseAction(${String(this.returnValue)})`;
  }
}

class CloseImperativeCommand implements fc.Command<DialogModel, DialogHarness> {
  public check(model: Readonly<DialogModel>): boolean {
    return model.open;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    expect(real.close("imperative")).toBeTruthy();
    model.open = false;
    model.focus = "trigger";
    model.events.push(openEvent(false, "imperative"));
    real.focusTrigger();
    model.focusReturns += 1;
    expect(real.focusCalls()).toBe(model.focusReturns);
    assertDialog(model, real);
  }

  public toString(): string {
    return "CloseImperative";
  }
}

class ToggleCommand implements fc.Command<DialogModel, DialogHarness> {
  public check(): boolean {
    return true;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    const wasOpen = model.open;

    expect(real.toggle("imperative")).toBeTruthy();

    if (wasOpen) {
      model.open = false;
      model.focus = "trigger";
      model.events.push(openEvent(false, "imperative"));
      real.focusTrigger();
      model.focusReturns += 1;
      expect(real.focusCalls()).toBe(model.focusReturns);
    } else {
      model.open = true;
      model.focus = "dialog";
      model.events.push(openEvent(true, "imperative"));
    }

    assertDialog(model, real);
  }

  public toString(): string {
    return "Toggle";
  }
}

class SetDismissibleCommand implements fc.Command<DialogModel, DialogHarness> {
  public constructor(private readonly value: boolean) {}

  public check(model: Readonly<DialogModel>): boolean {
    return model.dismissible !== this.value;
  }

  public run(model: DialogModel, real: DialogHarness): void {
    real.setDismissible(this.value);
    model.dismissible = this.value;
    assertDialog(model, real);
  }

  public toString(): string {
    return `SetDismissible(${String(this.value)})`;
  }
}

const dialogReasons = (variant: DialogVariant): readonly DialogReason[] =>
  variant === "alert-dialog"
    ? ["back", "escape-key"]
    : ["back", "escape-key", "outside-press"];

describe("dialog state-machine model", () => {
  it.each(["dialog", "alert-dialog"] as const)(
    "matches the open, close, and focus-return reference model for %s",
    async (variant) => {
      const reasonArbitrary = fc.constantFrom(...dialogReasons(variant));
      const returnValueArbitrary = fc.option(fc.string({ maxLength: 12 }), {
        nil: undefined,
      });
      const commandArbitrary: readonly fc.Arbitrary<
        fc.Command<DialogModel, DialogHarness>
      >[] = [
        fc.constant(new OpenFromTriggerCommand()),
        reasonArbitrary.map((reason) => new DismissCommand(reason)),
        returnValueArbitrary.map(
          (returnValue) => new CloseActionCommand(returnValue)
        ),
        fc.constant(new CloseImperativeCommand()),
        fc.constant(new ToggleCommand()),
        fc.boolean().map((value) => new SetDismissibleCommand(value)),
      ];

      await fc.assert(
        fc.property(
          fc.commands(commandArbitrary, { maxCommands: 24, size: "small" }),
          (commands) => {
            const real = createDialogHarness(variant);

            try {
              fc.modelRun(
                () => ({
                  model: createDialogModel(variant),
                  real,
                }),
                commands
              );
            } finally {
              real.dispose();
            }
          }
        ),
        optionsFor(variant === "dialog" ? 0xd1_a1_06 : 0xd1_a1_07, 50)
      );
    }
  );
});
