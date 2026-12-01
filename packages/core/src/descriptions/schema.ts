export type ComponentOptionScalar = boolean | number | string | null;

export type ComponentDescriptionJsonValue =
  | boolean
  | number
  | string
  | null
  | readonly ComponentDescriptionJsonValue[]
  | { readonly [key: string]: ComponentDescriptionJsonValue };

export type ComponentStatus = "planned" | "preview" | "released";

export const componentStatuses: readonly ComponentStatus[] = [
  "planned",
  "preview",
  "released",
];

export interface ComponentOption<
  Name extends string = string,
  Value extends ComponentOptionScalar = ComponentOptionScalar,
> {
  readonly name: Name;
  readonly values: readonly Value[];
  readonly default: Value;
  readonly description?: string;
}

export interface ComponentOptionAttributeValue<
  Value extends ComponentOptionScalar = ComponentOptionScalar,
> {
  readonly value: Value;
  readonly attribute: string;
}

export interface ComponentOptionAttribute<
  OptionName extends string = string,
  Value extends ComponentOptionScalar = ComponentOptionScalar,
> {
  readonly option: OptionName;
  readonly attribute: `data-${string}`;
  readonly values: readonly ComponentOptionAttributeValue<Value>[];
}

export interface ComponentRule<
  Name extends string = string,
  ReportId extends string = string,
> {
  readonly name: Name;
  readonly condition: string;
  readonly reportId: ReportId;
  readonly safeDefault: ComponentDescriptionJsonValue;
  readonly description?: string;
}

export type ComponentPartSource = "foundation-library" | "library";

export interface ComponentPart<
  Name extends string = string,
  Marker extends string = string,
> {
  readonly name: Name;
  readonly marker: Marker;
  readonly source: ComponentPartSource;
  readonly root?: boolean;
  readonly description?: string;
}

export type ComponentAgentActionParameterType = "boolean" | "number" | "string";

export interface ComponentAgentActionParameter<Name extends string = string> {
  readonly name: Name;
  readonly type: ComponentAgentActionParameterType;
  readonly required: boolean;
  readonly values?: readonly ComponentOptionScalar[];
  readonly description?: string;
}

export interface ComponentAgentAction<Name extends string = string> {
  readonly name: Name;
  readonly description: string;
  readonly parameters: readonly ComponentAgentActionParameter[];
}

export type ComponentWidthRange = "compact" | "expanded" | "medium";

export interface ComponentForms<FormName extends string = string> {
  readonly compact: FormName;
  readonly medium: FormName;
  readonly expanded: FormName;
}

export interface ComponentCase<Name extends string = string> {
  readonly name: Name;
  readonly options: Readonly<Partial<Record<string, ComponentOptionScalar>>>;
  readonly parts?: Readonly<Partial<Record<string, string>>>;
  readonly description?: string;
}

export interface ComponentDescription {
  readonly name: string;
  readonly options: readonly ComponentOption[];
  readonly attributes: readonly ComponentOptionAttribute[];
  readonly rules: readonly ComponentRule[];
  readonly parts: readonly ComponentPart[];
  readonly agent: readonly ComponentAgentAction[];
  readonly forms: ComponentForms;
  readonly status: ComponentStatus;
  readonly cases: readonly [ComponentCase, ...ComponentCase[]];
}
