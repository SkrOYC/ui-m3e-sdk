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

import { navigationPrimitive } from "@ui-m3e-sdk/core/behaviors/navigation";
import type { NavigationDestination } from "@ui-m3e-sdk/core/behaviors/navigation";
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

const destinations: readonly NavigationDestination[] = [
  { icon: "home", label: "Home", value: "home" },
  {
    badgeLabel: "3 new results",
    icon: "search",
    label: "Search",
    value: "search",
  },
  { icon: "bookmark", label: "Saved", secondary: true, value: "saved" },
  { icon: "settings", label: "Settings", secondary: true, value: "settings" },
];
const destinationValues = destinations.map((destination) => destination.value);

interface AppearanceState {
  barHeight: "standard" | "tall";
  indicatorWidth: "content" | "full";
  layout: "adaptive" | "expanded-rail" | "rail";
  mediumForm: "horizontal-bar" | "rail";
  railAlignment: "center" | "start";
  railWidth: "narrow" | "standard";
}

const initialAppearance: AppearanceState = {
  barHeight: "standard",
  indicatorWidth: "content",
  layout: "adaptive",
  mediumForm: "rail",
  railAlignment: "start",
  railWidth: "standard",
};

interface NavigationSnapshot {
  readonly barHeight?: string;
  readonly indicatorWidth?: string;
  readonly layout?: string;
  readonly mediumForm?: string;
  readonly railAlignment?: string;
  readonly railWidth?: string;
  readonly value: string | undefined;
}

interface NavigationEvent {
  readonly reason: string;
  readonly source: string;
  readonly value: string;
}

interface FakeNavigationElement {
  readonly compareDocumentPosition: (other: FakeNavigationElement) => number;
  readonly getClientRects: () => readonly unknown[];
  readonly isConnected: boolean;
  readonly order: number;
  visible: boolean;
}

interface NavigationHarness {
  readonly activate: (value: string) => boolean;
  readonly dispose: () => void;
  readonly events: NavigationEvent[];
  readonly itemAttrs: (
    value: string
  ) => Readonly<Record<string, string | undefined>>;
  readonly items: () => readonly {
    readonly label: string;
    readonly value: string;
  }[];
  readonly rootAttrs: () => Readonly<Record<string, string | undefined>>;
  readonly setAppearance: (patch: Partial<AppearanceState>) => void;
  readonly setControlledValue: (value: string) => void;
  readonly setReject: (rejectChanges: boolean) => void;
  readonly setSecondaryVisible: (visible: boolean) => void;
  readonly snapshot: () => NavigationSnapshot;
}

type NavigationInput = Parameters<typeof navigationPrimitive>[0];

const itemPropsFor = (destination: NavigationDestination) => ({
  badgeLabel: destination.badgeLabel,
  label: destination.label,
  secondary: destination.secondary,
  value: destination.value,
});

const createNavigationHarness = (controlled: boolean): NavigationHarness => {
  const events: NavigationEvent[] = [];
  const shared = { rejectChanges: false };
  const elementsByValue = new Map<string, FakeNavigationElement>();
  let currentOptions: NavigationInput = {
    ...initialAppearance,
    ...(controlled ? { value: "home" } : { defaultValue: "home" }),
    id: "nav-model",
    onValueChange: (value, details) => {
      events.push({
        reason: details.reason,
        source: details.source,
        value,
      });
      if (shared.rejectChanges) {
        details.cancel();
      }
    },
  };
  const instance = navigationPrimitive(currentOptions);

  for (const [order, destination] of destinations.entries()) {
    const element: FakeNavigationElement = {
      compareDocumentPosition: (other) => (other.order > order ? 4 : 2),
      getClientRects: () => (element.visible ? [{}] : []),
      isConnected: true,
      order,
      visible: true,
    };
    const part = instance.part("item", itemPropsFor(destination));

    Reflect.set(part, "el", element);
    elementsByValue.set(destination.value, element);
  }

  return {
    activate: (value) => instance.api.setValue(value),
    dispose: () => {
      instance.destroy();
    },
    events,
    itemAttrs: (value) => {
      const destination = destinations.find(
        (candidate) => candidate.value === value
      );

      if (destination === undefined) {
        throw new Error(`unknown destination ${value}`);
      }

      return partAttrs(instance.part("item", itemPropsFor(destination)));
    },
    items: () => instance.api.items(),
    rootAttrs: () => partAttrs(instance.part("root")),
    setAppearance: (patch) => {
      currentOptions = { ...currentOptions, ...patch };
      instance.setOptions(currentOptions);
    },
    setControlledValue: (value) => {
      currentOptions = { ...currentOptions, value };
      instance.setOptions(currentOptions);
    },
    setReject: (rejectChanges) => {
      shared.rejectChanges = rejectChanges;
    },
    setSecondaryVisible: (visible) => {
      for (const destination of destinations) {
        if (destination.secondary === true) {
          const element = elementsByValue.get(destination.value);

          if (element !== undefined) {
            element.visible = visible;
          }
        }
      }
    },
    snapshot: () => instance.get(),
  };
};

interface NavigationModel {
  appearance: AppearanceState;
  controlled: boolean;
  events: NavigationEvent[];
  rejectChanges: boolean;
  secondaryVisible: boolean;
  value: string | undefined;
}

const createNavigationModel = (controlled: boolean): NavigationModel => ({
  appearance: { ...initialAppearance },
  controlled,
  events: [],
  rejectChanges: false,
  secondaryVisible: true,
  value: "home",
});

const assertNavigation = (
  model: NavigationModel,
  real: NavigationHarness
): void => {
  const snapshot = real.snapshot();

  expect(snapshot.value).toBe(model.value);
  expect(snapshot.barHeight).toBe(model.appearance.barHeight);
  expect(snapshot.indicatorWidth).toBe(model.appearance.indicatorWidth);
  expect(snapshot.layout).toBe(model.appearance.layout);
  expect(snapshot.mediumForm).toBe(model.appearance.mediumForm);
  expect(snapshot.railAlignment).toBe(model.appearance.railAlignment);
  expect(snapshot.railWidth).toBe(model.appearance.railWidth);
  expect(real.events).toStrictEqual(model.events);

  const visibleItems = destinations
    .filter(
      (destination) => destination.secondary !== true || model.secondaryVisible
    )
    .map((destination) => ({
      label: destination.label,
      value: destination.value,
    }));

  expect(real.items()).toStrictEqual(visibleItems);

  const rootAttrs = real.rootAttrs();

  expect(rootAttrs["data-ui-m3e"]).toBe("navigation");
  expect(rootAttrs["data-ui-m3e-layout"]).toBe(model.appearance.layout);
  expect(rootAttrs["data-ui-m3e-medium-form"]).toBe(
    model.appearance.mediumForm
  );
  expect(rootAttrs["data-ui-m3e-rail-width"]).toBe(model.appearance.railWidth);
  expect(rootAttrs["data-ui-m3e-indicator-width"]).toBe(
    model.appearance.indicatorWidth
  );
  expect(rootAttrs["data-ui-m3e-rail-alignment"]).toBe(
    model.appearance.railAlignment
  );
  expect(rootAttrs["data-ui-m3e-bar-height"]).toBe(model.appearance.barHeight);
  expect(rootAttrs["data-ui-m3e-compact-form"]).toBe("bar");
  expect(rootAttrs["data-ui-m3e-expanded-form"]).toBe("expanded-rail");

  for (const destination of destinations) {
    const attrs = real.itemAttrs(destination.value);

    expect(attrs["data-ui-m3e"]).toBe("navigation-item");
    expect(attrs.type).toBe("button");
    expect(attrs["aria-current"]).toBe(
      model.value === destination.value ? "page" : undefined
    );
    expect(attrs["aria-label"]).toBe(
      destination.badgeLabel === undefined
        ? undefined
        : `${destination.label}, ${destination.badgeLabel}`
    );
    expect(attrs["data-ui-m3e-secondary"]).toBe(
      destination.secondary === true ? "" : undefined
    );
  }
};

class ActivateCommand implements fc.Command<
  NavigationModel,
  NavigationHarness
> {
  public constructor(private readonly value: string) {}

  public check(): boolean {
    return true;
  }

  public run(model: NavigationModel, real: NavigationHarness): void {
    const destination = destinations.find(
      (candidate) => candidate.value === this.value
    );
    const visible =
      destination !== undefined &&
      (destination.secondary !== true || model.secondaryVisible);
    const willReport = visible && this.value !== model.value;
    const changed = real.activate(this.value);
    let expectedChanged = false;

    if (willReport) {
      model.events.push({
        reason: "item-press",
        source: "programmatic",
        value: this.value,
      });

      if (!model.rejectChanges) {
        expectedChanged = true;
        if (!model.controlled) {
          model.value = this.value;
        }
      }
    }

    expect(changed).toBe(expectedChanged);
    assertNavigation(model, real);
  }

  public toString(): string {
    return `Activate(${this.value})`;
  }
}

class SetAppearanceCommand implements fc.Command<
  NavigationModel,
  NavigationHarness
> {
  public constructor(private readonly patch: Partial<AppearanceState>) {}

  public check(): boolean {
    return true;
  }

  public run(model: NavigationModel, real: NavigationHarness): void {
    real.setAppearance(this.patch);
    Object.assign(model.appearance, this.patch);
    assertNavigation(model, real);
  }

  public toString(): string {
    return `SetAppearance(${JSON.stringify(this.patch)})`;
  }
}

class SetSecondaryVisibleCommand implements fc.Command<
  NavigationModel,
  NavigationHarness
> {
  public constructor(private readonly visible: boolean) {}

  public check(model: Readonly<NavigationModel>): boolean {
    return model.secondaryVisible !== this.visible;
  }

  public run(model: NavigationModel, real: NavigationHarness): void {
    real.setSecondaryVisible(this.visible);
    model.secondaryVisible = this.visible;
    assertNavigation(model, real);
  }

  public toString(): string {
    return `SetSecondaryVisible(${String(this.visible)})`;
  }
}

class SetRejectCommand implements fc.Command<
  NavigationModel,
  NavigationHarness
> {
  public constructor(private readonly rejectChanges: boolean) {}

  public check(model: Readonly<NavigationModel>): boolean {
    return model.rejectChanges !== this.rejectChanges;
  }

  public run(model: NavigationModel, real: NavigationHarness): void {
    real.setReject(this.rejectChanges);
    model.rejectChanges = this.rejectChanges;
    assertNavigation(model, real);
  }

  public toString(): string {
    return `SetReject(${String(this.rejectChanges)})`;
  }
}

class SyncControlledValueCommand implements fc.Command<
  NavigationModel,
  NavigationHarness
> {
  public constructor(private readonly value: string) {}

  public check(model: Readonly<NavigationModel>): boolean {
    return model.controlled && model.value !== this.value;
  }

  public run(model: NavigationModel, real: NavigationHarness): void {
    real.setControlledValue(this.value);
    model.value = this.value;
    assertNavigation(model, real);
  }

  public toString(): string {
    return `SyncControlledValue(${this.value})`;
  }
}

const appearancePatches: readonly Partial<AppearanceState>[] = [
  { layout: "adaptive" },
  { layout: "rail" },
  { layout: "expanded-rail" },
  { mediumForm: "rail" },
  { mediumForm: "horizontal-bar" },
  { railWidth: "standard" },
  { railWidth: "narrow" },
  { indicatorWidth: "content" },
  { indicatorWidth: "full" },
  { railAlignment: "start" },
  { railAlignment: "center" },
  { barHeight: "standard" },
  { barHeight: "tall" },
];

describe("navigation state-machine model", () => {
  it.each([false, true])(
    "matches the selection and rail-state reference model (controlled=%s)",
    async (controlled) => {
      const commandArbitrary: readonly fc.Arbitrary<
        fc.Command<NavigationModel, NavigationHarness>
      >[] = [
        fc
          .constantFrom(...destinationValues, "missing")
          .map((value) => new ActivateCommand(value)),
        fc
          .constantFrom(...appearancePatches)
          .map((patch) => new SetAppearanceCommand(patch)),
        fc.boolean().map((visible) => new SetSecondaryVisibleCommand(visible)),
        fc.boolean().map((reject) => new SetRejectCommand(reject)),
        ...(controlled
          ? [
              fc
                .constantFrom(...destinationValues)
                .map((value) => new SyncControlledValueCommand(value)),
            ]
          : []),
      ];

      await fc.assert(
        fc.property(
          fc.commands(commandArbitrary, { maxCommands: 24, size: "small" }),
          (commands) => {
            const real = createNavigationHarness(controlled);

            try {
              fc.modelRun(
                () => ({
                  model: createNavigationModel(controlled),
                  real,
                }),
                commands
              );
            } finally {
              real.dispose();
            }
          }
        ),
        optionsFor(controlled ? 0x3a_7b_02 : 0x3a_7b_01, 50)
      );
    }
  );
});
