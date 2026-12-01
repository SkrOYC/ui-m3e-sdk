import type { ComponentDescription } from "./schema.js";

type DescribedOptions<
  Description extends Pick<ComponentDescription, "options">,
> = Description["options"][number];

export type ComponentOptionNames<
  Description extends Pick<ComponentDescription, "options">,
> = DescribedOptions<Description>["name"];

export type ComponentOptionValueFor<
  Description extends Pick<ComponentDescription, "options">,
  Name extends ComponentOptionNames<Description>,
> = Extract<
  DescribedOptions<Description>,
  { readonly name: Name }
>["values"][number];

export type AdapterOptionsFor<
  Description extends Pick<ComponentDescription, "options">,
> = {
  readonly [
    Name in ComponentOptionNames<Description>
  ]?: ComponentOptionValueFor<Description, Name>;
};

type SameUnion<First, Second> = [First] extends [Second]
  ? [Second] extends [First]
    ? true
    : false
  : false;

type OptionalTypeEqual<Actual, Expected> = [Actual] extends [
  Expected | undefined,
]
  ? [Expected | undefined] extends [Actual]
    ? true
    : false
  : false;

// A required property typed `T | undefined` is not parity with an optional
// adapter option: consumers would have to pass the key even though the
// description declares a default. Only a truly optional property qualifies.
type OptionValueParity<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
  Name extends ComponentOptionNames<Description>,
> = Name extends keyof AdapterOptions
  ? // oxlint-disable-next-line typescript/no-empty-object-type, typescript/ban-types
    {} extends Pick<AdapterOptions, Name>
    ? OptionalTypeEqual<
        AdapterOptions[Name],
        ComponentOptionValueFor<Description, Name>
      >
    : false
  : false;

type OptionValueParityUnion<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
> = {
  [Name in ComponentOptionNames<Description>]: OptionValueParity<
    Description,
    AdapterOptions,
    Name
  >;
}[ComponentOptionNames<Description>];

type OptionKeysHaveParity<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
> = SameUnion<keyof AdapterOptions, ComponentOptionNames<Description>>;

type OptionValuesHaveParity<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
> =
  false extends OptionValueParityUnion<Description, AdapterOptions>
    ? false
    : true;

export type AdapterOptionsHaveParity<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
> =
  OptionKeysHaveParity<Description, AdapterOptions> extends true
    ? OptionValuesHaveParity<Description, AdapterOptions>
    : false;

export type RequireAdapterOptionParity<
  Description extends Pick<ComponentDescription, "options">,
  AdapterOptions extends object,
> =
  AdapterOptionsHaveParity<Description, AdapterOptions> extends true
    ? AdapterOptions
    : never;
