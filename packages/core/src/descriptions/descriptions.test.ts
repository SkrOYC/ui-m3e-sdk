import {
  componentPartAttributes,
  defineComponentDescription,
  loadingIndicatorDescription,
} from "@ui-m3e-sdk/core/descriptions";
import type {
  AdapterOptionsFor,
  AdapterOptionsHaveParity,
} from "@ui-m3e-sdk/core/descriptions";
import { describe, expect, it, vi } from "vitest";

const validInput = () =>
  ({
    agent: [
      {
        description: "Activate the example control.",
        name: "activate",
        parameters: [],
      },
    ],
    attributes: [
      {
        attribute: "data-variant",
        option: "variant",
        values: [
          { attribute: "filled", value: "filled" },
          { attribute: "outlined", value: "outlined" },
        ],
      },
      {
        attribute: "data-size",
        option: "size",
        values: [
          { attribute: "medium", value: "medium" },
          { attribute: "small", value: "small" },
        ],
      },
    ],
    cases: [
      {
        name: "default",
        options: { size: "medium", variant: "filled" },
        parts: { root: "Example" },
      },
    ],
    forms: {
      compact: "control",
      expanded: "control",
      medium: "control",
    },
    name: "example-control",
    options: [
      {
        default: "filled",
        name: "variant",
        values: ["filled", "outlined"],
      },
      {
        default: "medium",
        name: "size",
        values: ["medium", "small"],
      },
    ],
    parts: [
      {
        marker: "example-control",
        name: "root",
        root: true,
        source: "foundation-library",
      },
    ],
    rules: [
      {
        condition: "The variant attribute is not one of the declared values.",
        name: "known-variant",
        reportId: "example-control.unknown-variant",
        safeDefault: "filled",
      },
    ],
    status: "planned",
  }) as const;

const exampleDescription = defineComponentDescription(validInput());

describe("adapter part attributes", () => {
  it("warns once without converting the unsupported value to text", () => {
    using warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
    const attributes = componentPartAttributes(exampleDescription, "root", {
      // @ts-expect-error JavaScript consumers can supply values outside the union.
      variant: {
        toString: () => {
          throw new Error("Unexpected conversion");
        },
      },
    });

    expect(attributes).toStrictEqual(
      componentPartAttributes(exampleDescription, "root")
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      "[component.unknown-option-value] The supplied option value is unsupported. The default was used. Use a declared value for this option or omit it. Details: component: example-control, option: variant"
    );
  });

  it("accepts omitted, undefined, valid, false and unrelated options silently", () => {
    using warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
    const options = { contained: false, unrelated: "unknown" };
    expect(
      componentPartAttributes(loadingIndicatorDescription, "root", options)
    ).toHaveProperty("data-ui-m3e-contained", "false");
    expect(
      componentPartAttributes(exampleDescription, "root", {
        variant: "outlined",
        size: undefined,
      })
    ).toStrictEqual(
      componentPartAttributes(exampleDescription, "root", {
        variant: "outlined",
      })
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("serializes root options and their defaults using the description's mapping", () => {
    const input = validInput();
    const description = defineComponentDescription({
      ...input,
      attributes: [
        {
          ...input.attributes[0],
          values: [
            input.attributes[0].values[0],
            { attribute: "border", value: "outlined" },
          ],
        },
        input.attributes[1],
      ],
    });

    expect(
      componentPartAttributes(description, "root", { variant: "outlined" })
    ).toStrictEqual({
      "data-ui-m3e": "example-control",
      "data-variant": "border",
      "data-size": "medium",
    });
  });

  it("adds the declared marker to a non-root part without root options", () => {
    const input = validInput();
    const description = defineComponentDescription({
      ...input,
      parts: [
        ...input.parts,
        {
          marker: "example-control-label",
          name: "label",
          source: "library",
        },
      ],
    });
    expect(componentPartAttributes(description, "label")).toStrictEqual({
      "data-ui-m3e": "example-control-label",
    });
  });
});

interface ExampleAdapterOptions {
  readonly size?: "medium" | "small";
  readonly variant?: "filled" | "outlined";
}

interface MissingAdapterOptions {
  readonly variant?: "filled" | "outlined";
}

describe("component description schema", () => {
  it("accepts a complete typed module and freezes its public data", () => {
    expect(exampleDescription.name).toBe("example-control");
    expect(exampleDescription.parts[0]?.marker).toBe("example-control");
    expect(Object.isFrozen(exampleDescription)).toBeTruthy();
    expect(Object.isFrozen(exampleDescription.options[0])).toBeTruthy();
    expect(Object.isFrozen(exampleDescription.cases[0]?.options)).toBeTruthy();
  });

  it("fails typechecking when a required top-level field is missing", () => {
    const input = validInput();
    const missingCases = {
      agent: input.agent,
      attributes: input.attributes,
      forms: input.forms,
      name: input.name,
      options: input.options,
      parts: input.parts,
      rules: input.rules,
      status: input.status,
    };

    // @ts-expect-error every description carries generated example cases
    expect(() => defineComponentDescription(missingCases)).toThrow(TypeError);
  });

  it("rejects option defaults and attribute mappings outside the declared values", () => {
    const wrongDefault = validInput();

    expect(() =>
      defineComponentDescription({
        ...wrongDefault,
        options: [
          {
            default: "elevated",
            name: "variant",
            values: ["filled", "outlined"],
          },
          wrongDefault.options[1],
        ],
      })
    ).toThrow("default must be one of its declared values");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        attributes: [validInput().attributes[0]],
      })
    ).toThrow("attributes must describe exactly the declared options");
  });

  it("rejects cases that use undeclared options or unavailable values", () => {
    expect(() =>
      defineComponentDescription({
        ...validInput(),
        cases: [
          {
            name: "invalid",
            options: { unknown: "filled" },
          },
        ],
      })
    ).toThrow("undeclared option");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        cases: [
          {
            name: "invalid",
            options: { variant: "elevated" },
          },
        ],
      })
    ).toThrow("unavailable value");
  });

  it("rejects empty case lists and cases that misuse parts", () => {
    const emptyCases = { ...validInput(), cases: [] };

    expect(() =>
      // @ts-expect-error the tuple type already rejects empty case lists at compile time
      defineComponentDescription(emptyCases)
    ).toThrow("cases must not be empty");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        cases: [
          {
            name: "invalid",
            options: { variant: "filled" },
            parts: { unknown: "Example" },
          },
        ],
      })
    ).toThrow("undeclared part");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        cases: [
          {
            name: "invalid",
            options: { variant: "filled" },
            parts: { root: "  " },
          },
        ],
      })
    ).toThrow("must not be empty");
  });

  it("rejects duplicate option values and duplicate serialized attribute values", () => {
    expect(() =>
      defineComponentDescription({
        ...validInput(),
        options: [
          {
            default: "filled",
            name: "variant",
            values: ["filled", "outlined", "filled"],
          },
          validInput().options[1],
        ],
      })
    ).toThrow("values must be unique");

    const duplicatedSerialization = validInput();

    expect(() =>
      defineComponentDescription({
        ...duplicatedSerialization,
        attributes: [
          {
            attribute: "data-variant",
            option: "variant",
            values: [
              { attribute: "filled", value: "filled" },
              { attribute: "filled", value: "outlined" },
            ],
          },
          duplicatedSerialization.attributes[1],
        ],
      })
    ).toThrow("serialized values");
  });

  it("enforces the <component>[-<part>] marker convention", () => {
    expect(() =>
      defineComponentDescription({
        ...validInput(),
        parts: [
          {
            marker: "wrong-root",
            name: "root",
            root: true,
            source: "foundation-library",
          },
        ],
      })
    ).toThrow("root part");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        parts: [
          validInput().parts[0],
          {
            marker: "example-control-wrong",
            name: "label",
            source: "library",
          },
        ],
      })
    ).toThrow("convention");

    expect(() =>
      defineComponentDescription({
        ...validInput(),
        parts: [
          {
            marker: "Example-Control",
            name: "root",
            root: true,
            source: "foundation-library",
          },
        ],
      })
    ).toThrow("kebab-case");

    expect(
      defineComponentDescription({
        ...validInput(),
        parts: [
          validInput().parts[0],
          {
            marker: "example-control-label",
            name: "label",
            source: "library",
          },
        ],
      }).parts[1]?.marker
    ).toBe("example-control-label");
  });
});

describe("adapter option parity", () => {
  it("derives optional adapter options from the description literals", () => {
    const options: AdapterOptionsFor<typeof exampleDescription> = {
      size: "small",
      variant: "outlined",
    };
    const parity: AdapterOptionsHaveParity<
      typeof exampleDescription,
      ExampleAdapterOptions
    > = true;

    expect(options.variant).toBe("outlined");
    expect(parity).toBeTruthy();
  });

  it("fails compile-time parity when an adapter drops a declared option", () => {
    const missingParity: AdapterOptionsHaveParity<
      typeof exampleDescription,
      MissingAdapterOptions
    > = false;

    // @ts-expect-error the size option is declared by the description but missing here
    const missingParityCannotPass: AdapterOptionsHaveParity<
      typeof exampleDescription,
      MissingAdapterOptions
    > = true;

    expect(missingParity).toBeFalsy();
    expect(missingParityCannotPass).toBeTruthy();
  });

  it("fails compile-time parity for renamed options and wrong value types", () => {
    interface RenamedAdapterOptions {
      readonly size?: "medium" | "small";
      readonly style?: "filled" | "outlined";
    }
    interface WrongValueAdapterOptions {
      readonly size?: "medium" | "large" | "small";
      readonly variant?: "filled" | "outlined";
    }

    const renamedParity: AdapterOptionsHaveParity<
      typeof exampleDescription,
      RenamedAdapterOptions
    > = false;
    const wrongValueParity: AdapterOptionsHaveParity<
      typeof exampleDescription,
      WrongValueAdapterOptions
    > = false;

    expect(renamedParity).toBeFalsy();
    expect(wrongValueParity).toBeFalsy();
  });

  it("fails compile-time parity when a required key hides behind undefined", () => {
    interface RequiredUndefinedAdapterOptions {
      readonly size: "medium" | "small" | undefined;
      readonly variant?: "filled" | "outlined";
    }

    const requiredParity: AdapterOptionsHaveParity<
      typeof exampleDescription,
      RequiredUndefinedAdapterOptions
    > = false;

    // @ts-expect-error a required `T | undefined` key is not an optional adapter option
    const requiredParityCannotPass: AdapterOptionsHaveParity<
      typeof exampleDescription,
      RequiredUndefinedAdapterOptions
    > = true;

    expect(requiredParity).toBeFalsy();
    expect(requiredParityCannotPass).toBeTruthy();
  });
});
