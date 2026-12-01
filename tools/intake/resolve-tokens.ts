import type {
  CallArgument,
  Expression,
  NumberExpression,
  PropertyDeclaration,
  ReferenceExpression,
} from "./kotlin-token-parser.ts";
import type { TokenCorpus } from "./token-corpus.ts";
import { canonicalTokenName } from "./token-names.ts";

export interface NumberValue {
  readonly kind: "number";
  readonly numericValue: number;
  readonly suffix: "f" | null;
  readonly text: string;
}

export interface DimensionValue {
  readonly kind: "dimension";
  readonly numericValue: number;
  readonly text: string;
  readonly unit: "dp" | "sp";
}

export interface ColorValue {
  readonly blue: number;
  readonly green: number;
  readonly hex: string;
  readonly kind: "color";
  readonly red: number;
}

export interface ReferenceValue {
  readonly kind: "reference";
  readonly target: string;
}

export interface ExternalValue {
  readonly kind: "external";
  readonly path: string;
}

export interface ParameterValue {
  readonly kind: "parameter";
  readonly name: string;
}

export interface KeyValue {
  readonly id: number;
  readonly keyType: "color" | "motion-scheme" | "shape" | "typography";
  readonly kind: "key";
  readonly name: string;
}

export interface RoundedShapeValue {
  readonly corners: {
    readonly bottomEnd: ResolvedValue;
    readonly bottomStart: ResolvedValue;
    readonly topEnd: ResolvedValue;
    readonly topStart: ResolvedValue;
  };
  readonly kind: "rounded-shape";
  readonly uniform: boolean;
}

export interface ShapeConstantValue {
  readonly external: string;
  readonly kind: "shape-constant";
  readonly shape: "circle" | "rectangle";
}

export interface CornerSizeValue {
  readonly kind: "corner-size";
  readonly value: ResolvedValue;
}

export interface CubicBezierValue {
  readonly kind: "cubic-bezier";
  readonly x1: number;
  readonly x2: number;
  readonly y1: number;
  readonly y2: number;
}

export interface TextStyleValue {
  readonly base: string | null;
  readonly fields: Readonly<Record<string, ResolvedValue>>;
  readonly kind: "text-style";
}

export interface LineHeightStyleValue {
  readonly alignment: ResolvedValue;
  readonly kind: "line-height-style";
  readonly trim: ResolvedValue;
}

export interface PlatformTextStyleValue {
  readonly kind: "platform-text-style";
}

export interface ElvisValue {
  readonly fallback: ResolvedValue;
  readonly kind: "elvis";
  readonly value: ResolvedValue;
}

export interface NullValue {
  readonly kind: "null";
}

export interface BooleanValue {
  readonly kind: "boolean";
  readonly value: boolean;
}

export type ResolvedValue =
  | BooleanValue
  | ColorValue
  | CornerSizeValue
  | CubicBezierValue
  | DimensionValue
  | ElvisValue
  | ExternalValue
  | KeyValue
  | LineHeightStyleValue
  | NullValue
  | NumberValue
  | ParameterValue
  | PlatformTextStyleValue
  | ReferenceValue
  | RoundedShapeValue
  | ShapeConstantValue
  | TextStyleValue;

type ReferenceResolution =
  | { readonly kind: "external"; readonly path: string }
  | { readonly kind: "helper"; readonly declaration: PropertyDeclaration }
  | { readonly kind: "parameter"; readonly name: string }
  | { readonly kind: "token"; readonly target: string };

const keyConstructorTypes = new Map<
  string,
  "color" | "motion-scheme" | "shape" | "typography"
>([
  ["ColorToken", "color"],
  ["MotionSchemeToken", "motion-scheme"],
  ["ShapeToken", "shape"],
  ["TypographyToken", "typography"],
]);

const evaluateNumber = (
  expression: NumberExpression
): DimensionValue | NumberValue => {
  if (expression.unit !== null) {
    return {
      kind: "dimension",
      numericValue: expression.numericValue,
      text: expression.text,
      unit: expression.unit,
    };
  }

  return {
    kind: "number",
    numericValue: expression.numericValue,
    suffix: expression.suffix,
    text: expression.text,
  };
};

const resolveReference = (
  expression: ReferenceExpression,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus
): ReferenceResolution => {
  const [first, second] = expression.path;

  if (first === undefined) {
    throw new Error("empty reference path");
  }

  if (expression.path.length === 1) {
    if (objectName !== null) {
      const objectProperties = corpus.properties.get(objectName);

      if (objectProperties?.has(first) === true) {
        return {
          kind: "token",
          target: canonicalTokenName(objectName, first),
        };
      }

      const parameter = corpus.objects
        .get(objectName)
        ?.constructorParameters.find((candidate) => candidate.name === first);

      if (parameter !== undefined) {
        return { kind: "parameter", name: first };
      }
    }

    const helper = corpus.topLevel.get(filePath)?.get(first);

    if (helper !== undefined) {
      return { declaration: helper, kind: "helper" };
    }

    return { kind: "external", path: expression.path.join(".") };
  }

  if (
    expression.path.length === 2 &&
    second !== undefined &&
    corpus.properties.get(first)?.has(second) === true
  ) {
    return { kind: "token", target: canonicalTokenName(first, second) };
  }

  return { kind: "external", path: expression.path.join(".") };
};

const positionalArguments = (
  callArguments: readonly CallArgument[],
  callee: string
): readonly Expression[] => {
  if (callArguments.some((argument) => argument.name !== null)) {
    throw new Error(`${callee} does not support named arguments here`);
  }

  return callArguments.map((argument) => argument.value);
};

const namedArguments = (
  callArguments: readonly CallArgument[],
  callee: string
): Map<string, Expression> => {
  const named = new Map<string, Expression>();

  for (const argument of callArguments) {
    if (argument.name === null) {
      throw new Error(`${callee} requires named arguments`);
    }

    if (named.has(argument.name)) {
      throw new Error(`${callee} repeats argument ${argument.name}`);
    }

    named.set(argument.name, argument.value);
  }

  return named;
};

const requireNumberValue = (
  value: ResolvedValue,
  callee: string
): NumberValue => {
  if (value.kind !== "number") {
    throw new Error(
      `${callee} requires a numeric argument, found ${value.kind}`
    );
  }

  return value;
};

const requireDimensionValue = (
  value: ResolvedValue,
  callee: string
): DimensionValue => {
  if (value.kind !== "dimension") {
    throw new Error(
      `${callee} requires a dimension argument, found ${value.kind}`
    );
  }

  return value;
};

const colorComponent = (
  argumentsByName: Map<string, Expression>,
  name: string,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus,
  helpers: readonly string[]
): number => {
  const expression = argumentsByName.get(name);

  if (expression === undefined) {
    throw new Error(`Color is missing ${name}`);
  }

  const value = requireNumberValue(
    evaluateExpressionInternal(
      expression,
      objectName,
      filePath,
      corpus,
      helpers
    ),
    "Color"
  );

  if (
    !Number.isInteger(value.numericValue) ||
    value.numericValue < 0 ||
    value.numericValue > 255
  ) {
    throw new Error(
      `Color component ${name} is outside the 0-255 integer range`
    );
  }

  return value.numericValue;
};

// eslint-disable-next-line complexity -- the evaluator intentionally keeps the token grammar's exhaustive dispatch in one place.
const evaluateExpressionInternal = (
  expression: Expression,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus,
  helpers: readonly string[]
): ResolvedValue => {
  if (expression.kind === "number") {
    return evaluateNumber(expression);
  }

  if (expression.kind === "literal") {
    if (expression.literal === "null") {
      return { kind: "null" };
    }

    return { kind: "boolean", value: expression.literal === "true" };
  }

  if (expression.kind === "elvis") {
    return {
      fallback: evaluateExpressionInternal(
        expression.fallback,
        objectName,
        filePath,
        corpus,
        helpers
      ),
      kind: "elvis",
      value: evaluateExpressionInternal(
        expression.value,
        objectName,
        filePath,
        corpus,
        helpers
      ),
    };
  }

  if (expression.kind === "reference") {
    const resolution = resolveReference(
      expression,
      objectName,
      filePath,
      corpus
    );

    if (resolution.kind === "token") {
      return { kind: "reference", target: resolution.target };
    }

    if (resolution.kind === "parameter") {
      return { kind: "parameter", name: resolution.name };
    }

    if (resolution.kind === "helper") {
      const helperId = `${resolution.declaration.filePath}#${resolution.declaration.property}`;

      if (helpers.includes(helperId)) {
        throw new Error(`cyclic helper reference ${helperId}`);
      }

      return evaluateExpressionInternal(
        resolution.declaration.expression,
        resolution.declaration.objectName,
        resolution.declaration.filePath,
        corpus,
        [...helpers, helperId]
      );
    }

    if (resolution.path === "CircleShape") {
      return {
        external: resolution.path,
        kind: "shape-constant",
        shape: "circle",
      };
    }

    if (resolution.path === "RectangleShape") {
      return {
        external: resolution.path,
        kind: "shape-constant",
        shape: "rectangle",
      };
    }

    return { kind: "external", path: resolution.path };
  }

  const callee = expression.callee.path.join(".");

  if (callee === "Color") {
    const argumentsByName = namedArguments(expression.arguments, callee);
    const red = colorComponent(
      argumentsByName,
      "red",
      objectName,
      filePath,
      corpus,
      helpers
    );
    const green = colorComponent(
      argumentsByName,
      "green",
      objectName,
      filePath,
      corpus,
      helpers
    );
    const blue = colorComponent(
      argumentsByName,
      "blue",
      objectName,
      filePath,
      corpus,
      helpers
    );
    const hex = [red, green, blue]
      .map((component) => component.toString(16).padStart(2, "0"))
      .join("");

    return { blue, green, hex: `#${hex}`, kind: "color", red };
  }

  const keyType = keyConstructorTypes.get(callee);

  if (keyType !== undefined) {
    const args = positionalArguments(expression.arguments, callee);

    if (args.length !== 1 || args[0] === undefined) {
      throw new Error(`${callee} requires exactly one key id`);
    }

    const id = requireNumberValue(
      evaluateExpressionInternal(
        args[0],
        objectName,
        filePath,
        corpus,
        helpers
      ),
      callee
    );

    if (!Number.isInteger(id.numericValue) || id.numericValue < 0) {
      throw new Error(`${callee} key id must be a non-negative integer`);
    }

    return { id: id.numericValue, keyType, kind: "key", name: callee };
  }

  if (callee === "RoundedCornerShape") {
    if (
      expression.arguments.length === 1 &&
      expression.arguments[0]?.name === null
    ) {
      const [firstArgument] = expression.arguments;
      const corner = requireDimensionValue(
        evaluateExpressionInternal(
          firstArgument.value,
          objectName,
          filePath,
          corpus,
          helpers
        ),
        callee
      );

      return {
        corners: {
          bottomEnd: corner,
          bottomStart: corner,
          topEnd: corner,
          topStart: corner,
        },
        kind: "rounded-shape",
        uniform: true,
      };
    }

    const argumentsByName = namedArguments(expression.arguments, callee);
    const cornerNames = [
      "topStart",
      "topEnd",
      "bottomEnd",
      "bottomStart",
    ] as const;
    const corners: Partial<
      Record<(typeof cornerNames)[number], DimensionValue>
    > = {};

    for (const cornerName of cornerNames) {
      const cornerExpression = argumentsByName.get(cornerName);

      if (cornerExpression === undefined) {
        throw new Error(`${callee} is missing ${cornerName}`);
      }

      corners[cornerName] = requireDimensionValue(
        evaluateExpressionInternal(
          cornerExpression,
          objectName,
          filePath,
          corpus,
          helpers
        ),
        callee
      );
    }

    if (argumentsByName.size !== cornerNames.length) {
      throw new Error(`${callee} has an unsupported corner argument`);
    }

    const { bottomEnd, bottomStart, topEnd, topStart } = corners;

    if (
      bottomEnd === undefined ||
      bottomStart === undefined ||
      topEnd === undefined ||
      topStart === undefined
    ) {
      throw new Error(`${callee} corner resolution failed`);
    }

    return {
      corners: { bottomEnd, bottomStart, topEnd, topStart },
      kind: "rounded-shape",
      uniform: false,
    };
  }

  if (callee === "CornerSize") {
    const args = positionalArguments(expression.arguments, callee);

    if (args.length !== 1 || args[0] === undefined) {
      throw new Error("CornerSize requires exactly one value");
    }

    return {
      kind: "corner-size",
      value: evaluateExpressionInternal(
        args[0],
        objectName,
        filePath,
        corpus,
        helpers
      ),
    };
  }

  if (callee === "CubicBezierEasing") {
    const args = positionalArguments(expression.arguments, callee);

    if (args.length !== 4) {
      throw new Error("CubicBezierEasing requires four control points");
    }

    const points = args.map(
      (argument) =>
        requireNumberValue(
          evaluateExpressionInternal(
            argument,
            objectName,
            filePath,
            corpus,
            helpers
          ),
          callee
        ).numericValue
    );
    const [x1, y1, x2, y2] = points;

    if (
      x1 === undefined ||
      y1 === undefined ||
      x2 === undefined ||
      y2 === undefined
    ) {
      throw new Error("CubicBezierEasing control point resolution failed");
    }

    return { kind: "cubic-bezier", x1, x2, y1, y2 };
  }

  if (callee === "LineHeightStyle") {
    const argumentsByName = namedArguments(expression.arguments, callee);
    const alignment = argumentsByName.get("alignment");
    const trim = argumentsByName.get("trim");

    if (
      alignment === undefined ||
      trim === undefined ||
      argumentsByName.size !== 2
    ) {
      throw new Error("LineHeightStyle requires exactly alignment and trim");
    }

    return {
      alignment: evaluateExpressionInternal(
        alignment,
        objectName,
        filePath,
        corpus,
        helpers
      ),
      kind: "line-height-style",
      trim: evaluateExpressionInternal(
        trim,
        objectName,
        filePath,
        corpus,
        helpers
      ),
    };
  }

  if (callee === "defaultPlatformTextStyle") {
    if (expression.arguments.length !== 0) {
      throw new Error("defaultPlatformTextStyle takes no arguments");
    }

    return { kind: "platform-text-style" };
  }

  if (
    callee === "DefaultTextStyle.copy" ||
    callee === "TextStyle.Default.copy"
  ) {
    let base: TextStyleValue;

    if (callee === "TextStyle.Default.copy") {
      base = { base: "TextStyle.Default", fields: {}, kind: "text-style" };
    } else {
      const helper = corpus.topLevel.get(filePath)?.get("DefaultTextStyle");

      if (helper === undefined) {
        throw new Error(
          "DefaultTextStyle.copy requires DefaultTextStyle in the same file"
        );
      }

      const helperId = `${helper.filePath}#${helper.property}`;

      if (helpers.includes(helperId)) {
        throw new Error(`cyclic helper reference ${helperId}`);
      }

      const evaluatedBase = evaluateExpressionInternal(
        helper.expression,
        helper.objectName,
        helper.filePath,
        corpus,
        [...helpers, helperId]
      );

      if (evaluatedBase.kind !== "text-style") {
        throw new Error("DefaultTextStyle did not evaluate to a text style");
      }

      base = evaluatedBase;
    }

    const fields: Record<string, ResolvedValue> = { ...base.fields };

    for (const argument of expression.arguments) {
      if (argument.name === null) {
        throw new Error(`${callee} requires named arguments`);
      }

      fields[argument.name] = evaluateExpressionInternal(
        argument.value,
        objectName,
        filePath,
        corpus,
        helpers
      );
    }

    return { base: base.base, fields, kind: "text-style" };
  }

  throw new Error(`unsupported expression form ${callee}`);
};

export const evaluateExpression = (
  expression: Expression,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus
): ResolvedValue =>
  evaluateExpressionInternal(expression, objectName, filePath, corpus, []);

const collectReferencesInternal = (
  expression: Expression,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus,
  output: Set<string>,
  helpers: readonly string[]
): void => {
  if (expression.kind === "number" || expression.kind === "literal") {
    return;
  }

  if (expression.kind === "elvis") {
    collectReferencesInternal(
      expression.value,
      objectName,
      filePath,
      corpus,
      output,
      helpers
    );
    collectReferencesInternal(
      expression.fallback,
      objectName,
      filePath,
      corpus,
      output,
      helpers
    );
    return;
  }

  if (expression.kind === "reference") {
    const resolution = resolveReference(
      expression,
      objectName,
      filePath,
      corpus
    );

    if (resolution.kind === "token") {
      output.add(resolution.target);
      return;
    }

    if (resolution.kind === "helper") {
      const helperId = `${resolution.declaration.filePath}#${resolution.declaration.property}`;

      if (!helpers.includes(helperId)) {
        collectReferencesInternal(
          resolution.declaration.expression,
          resolution.declaration.objectName,
          resolution.declaration.filePath,
          corpus,
          output,
          [...helpers, helperId]
        );
      }
    }

    return;
  }

  const callee = expression.callee.path.join(".");

  if (callee === "DefaultTextStyle.copy") {
    const helper = corpus.topLevel.get(filePath)?.get("DefaultTextStyle");

    if (helper !== undefined) {
      const helperId = `${helper.filePath}#${helper.property}`;

      if (!helpers.includes(helperId)) {
        collectReferencesInternal(
          helper.expression,
          helper.objectName,
          helper.filePath,
          corpus,
          output,
          [...helpers, helperId]
        );
      }
    }
  }

  for (const argument of expression.arguments) {
    collectReferencesInternal(
      argument.value,
      objectName,
      filePath,
      corpus,
      output,
      helpers
    );
  }
};

export const canonicalReferences = (
  expression: Expression,
  objectName: string | null,
  filePath: string,
  corpus: TokenCorpus
): string[] => {
  const output = new Set<string>();
  collectReferencesInternal(
    expression,
    objectName,
    filePath,
    corpus,
    output,
    []
  );

  return [...output].toSorted((first, second) => first.localeCompare(second));
};
