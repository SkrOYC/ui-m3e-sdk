import type { IntakeArtifact } from "./artifact-diff.ts";
import { stableArrayJson, stableJson } from "./json.ts";
import type { PropertyDeclaration } from "./kotlin-token-parser.ts";
import type { PinnedTokenSource } from "./pinned-source.ts";
import { canonicalReferences, evaluateExpression } from "./resolve-tokens.ts";
import type { ResolvedValue } from "./resolve-tokens.ts";
import type {
  ReferenceRegistries,
  SupplementProvenance,
} from "./supplement.ts";
import type { TokenCorpus } from "./token-corpus.ts";
import { requireObjectProperty } from "./token-corpus.ts";
import {
  canonicalTokenName,
  customPropertyName,
  inferTokenValueType,
  tokenValueTypeForResolvedKind,
  typedTokenName,
  tokenFamily,
} from "./token-names.ts";
import type { TokenFamily, TokenValueType } from "./token-names.ts";

export type { IntakeArtifact } from "./artifact-diff.ts";

export interface ColorSchemesValue {
  readonly dark: ResolvedValue;
  readonly kind: "color-schemes";
  readonly light: ResolvedValue;
}

export interface SpringValue {
  readonly damping: ResolvedValue;
  readonly kind: "spring";
  readonly stiffness: ResolvedValue;
}

export interface MotionSpringSchemesValue {
  readonly expressive: SpringValue;
  readonly kind: "motion-spring-schemes";
  readonly standard: SpringValue;
}

export type OutputValue =
  | ColorSchemesValue
  | MotionSpringSchemesValue
  | ResolvedValue;

export interface ValueSourceLocation {
  readonly column: number;
  readonly expression: string;
  readonly filePath: string;
  readonly line: number;
  readonly objectName: string | null;
  readonly property: string;
  readonly role: string;
}

export interface ValueToken {
  readonly customProperty: string;
  readonly family: TokenFamily;
  readonly keyId?: number;
  readonly name: string;
  readonly origin: "behavior-reference" | "pinned-reference";
  readonly provenance?: SupplementProvenance;
  readonly references: readonly string[];
  readonly resolvedReferences: readonly string[];
  readonly sources: readonly ValueSourceLocation[];
  readonly type: TokenValueType;
  readonly typedName: string;
  readonly unit?: string | null;
  readonly value: unknown;
}

interface TokenDraft {
  customProperty: string;
  family: TokenFamily;
  keyId?: number;
  name: string;
  origin: "behavior-reference" | "pinned-reference";
  provenance?: SupplementProvenance;
  references: string[];
  resolvedReferences: string[];
  sources: ValueSourceLocation[];
  type: TokenValueType;
  typedName: string;
  unit?: string | null;
  value: unknown;
}

export interface EmissionCounts {
  readonly componentTokens: number;
  readonly declarations: number;
  readonly deviations: number;
  readonly outputTokens: number;
  readonly referenceTokens: number;
  readonly sourceFiles: number;
  readonly supplementTokens: number;
  readonly systemTokens: number;
  readonly unknownTokenForms: number;
}

export interface EmissionResult {
  readonly artifacts: readonly IntakeArtifact[];
  readonly counts: EmissionCounts;
}

const systemObjectNames = new Set([
  "ColorDarkTokens",
  "ColorLightTokens",
  "ColorSchemeKeyTokens",
  "ElevationTokens",
  "ExpressiveMotionTokens",
  "MotionSchemeKeyTokens",
  "MotionTokens",
  "PaletteTokens",
  "ShapeKeyTokens",
  "ShapeTokens",
  "StandardMotionTokens",
  "StateTokens",
  "TypeScaleTokens",
  "TypefaceTokens",
  "TypographyKeyTokens",
  "TypographyTokens",
]);

const compareStrings = (first: string, second: string): number =>
  first.localeCompare(second);

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].toSorted(compareStrings);

const sourceLocation = (
  declaration: PropertyDeclaration,
  role: string
): ValueSourceLocation => ({
  column: declaration.column,
  expression: declaration.expressionSource,
  filePath: declaration.filePath,
  line: declaration.line,
  objectName: declaration.objectName,
  property: declaration.property,
  role,
});

const evaluateDeclaration = (
  declaration: PropertyDeclaration,
  corpus: TokenCorpus
): ResolvedValue =>
  evaluateExpression(
    declaration.expression,
    declaration.objectName,
    declaration.filePath,
    corpus
  );

const declarationReferences = (
  declaration: PropertyDeclaration,
  corpus: TokenCorpus
): string[] =>
  canonicalReferences(
    declaration.expression,
    declaration.objectName,
    declaration.filePath,
    corpus
  );

const makeDraft = (
  objectName: string,
  property: string,
  type: TokenValueType,
  value: unknown,
  references: readonly string[],
  sources: readonly ValueSourceLocation[],
  keyId?: number
): TokenDraft => {
  const name = canonicalTokenName(objectName, property);
  const draft: TokenDraft = {
    customProperty: customPropertyName(name),
    family: tokenFamily(name),
    name,
    origin: "pinned-reference",
    references: uniqueSorted(references),
    resolvedReferences: [],
    sources: [...sources],
    type,
    typedName: typedTokenName(name),
    value,
  };

  if (keyId !== undefined) {
    draft.keyId = keyId;
  }

  return draft;
};

const keyIdFrom = (
  declaration: PropertyDeclaration,
  corpus: TokenCorpus,
  expectedKeyType: "color" | "motion-scheme" | "shape" | "typography"
): number => {
  const key = evaluateDeclaration(declaration, corpus);

  if (key.kind !== "key" || key.keyType !== expectedKeyType) {
    throw new Error(
      `${declaration.objectName ?? "top-level"}.${declaration.property} is not a ${expectedKeyType} key`
    );
  }

  return key.id;
};

const validateTokenForms = (corpus: TokenCorpus): string[] => {
  const unknownForms: string[] = [];

  for (const declaration of corpus.declarations) {
    try {
      evaluateDeclaration(declaration, corpus);
      declarationReferences(declaration, corpus);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      unknownForms.push(
        `${declaration.filePath}:${String(declaration.line)}:${String(declaration.column)} ${declaration.objectName ?? "top-level"}.${declaration.property}: ${message}`
      );
    }
  }

  return unknownForms;
};

const simpleToken = (
  declaration: PropertyDeclaration,
  corpus: TokenCorpus,
  typeOverride?: TokenValueType
): TokenDraft => {
  if (declaration.objectName === null) {
    throw new Error(
      `cannot emit top-level helper ${declaration.property} as a token`
    );
  }

  const name = canonicalTokenName(declaration.objectName, declaration.property);

  return makeDraft(
    declaration.objectName,
    declaration.property,
    typeOverride ??
      inferTokenValueType(
        declaration.objectName,
        declaration.property,
        declaration.declaredType,
        name
      ),
    evaluateDeclaration(declaration, corpus),
    declarationReferences(declaration, corpus),
    [sourceLocation(declaration, "definition")]
  );
};

const colorRoleTokens = (corpus: TokenCorpus): TokenDraft[] => {
  const keys = corpus.properties.get("ColorSchemeKeyTokens");

  if (keys === undefined) {
    throw new Error("missing ColorSchemeKeyTokens");
  }

  const tokens: TokenDraft[] = [];

  for (const key of keys.values()) {
    const light = requireObjectProperty(
      corpus,
      "ColorLightTokens",
      key.property
    );
    const dark = requireObjectProperty(corpus, "ColorDarkTokens", key.property);
    const value: ColorSchemesValue = {
      dark: evaluateDeclaration(dark, corpus),
      kind: "color-schemes",
      light: evaluateDeclaration(light, corpus),
    };

    tokens.push(
      makeDraft(
        "ColorSchemeKeyTokens",
        key.property,
        "color",
        value,
        [
          ...declarationReferences(light, corpus),
          ...declarationReferences(dark, corpus),
        ],
        [
          sourceLocation(key, "key"),
          sourceLocation(light, "light"),
          sourceLocation(dark, "dark"),
        ],
        keyIdFrom(key, corpus, "color")
      )
    );
  }

  return tokens;
};

const shapeRoleTokens = (corpus: TokenCorpus): TokenDraft[] => {
  const keys = corpus.properties.get("ShapeKeyTokens");

  if (keys === undefined) {
    throw new Error("missing ShapeKeyTokens");
  }

  const tokens: TokenDraft[] = [];

  for (const key of keys.values()) {
    const definition = requireObjectProperty(
      corpus,
      "ShapeTokens",
      key.property
    );

    tokens.push(
      makeDraft(
        "ShapeKeyTokens",
        key.property,
        "shape",
        evaluateDeclaration(definition, corpus),
        declarationReferences(definition, corpus),
        [sourceLocation(key, "key"), sourceLocation(definition, "definition")],
        keyIdFrom(key, corpus, "shape")
      )
    );
  }

  return tokens;
};

const typographyRoleTokens = (corpus: TokenCorpus): TokenDraft[] => {
  const keys = corpus.properties.get("TypographyKeyTokens");

  if (keys === undefined) {
    throw new Error("missing TypographyKeyTokens");
  }

  const tokens: TokenDraft[] = [];

  for (const key of keys.values()) {
    const definition = requireObjectProperty(
      corpus,
      "TypographyTokens",
      key.property
    );

    tokens.push(
      makeDraft(
        "TypographyKeyTokens",
        key.property,
        "typography",
        evaluateDeclaration(definition, corpus),
        declarationReferences(definition, corpus),
        [sourceLocation(key, "key"), sourceLocation(definition, "definition")],
        keyIdFrom(key, corpus, "typography")
      )
    );
  }

  return tokens;
};

const motionSpringTokens = (corpus: TokenCorpus): TokenDraft[] => {
  const keys = corpus.properties.get("MotionSchemeKeyTokens");

  if (keys === undefined) {
    throw new Error("missing MotionSchemeKeyTokens");
  }

  const tokens: TokenDraft[] = [];

  for (const key of keys.values()) {
    const dampingName = `Spring${key.property}Damping`;
    const stiffnessName = `Spring${key.property}Stiffness`;
    const expressiveDamping = requireObjectProperty(
      corpus,
      "ExpressiveMotionTokens",
      dampingName
    );
    const expressiveStiffness = requireObjectProperty(
      corpus,
      "ExpressiveMotionTokens",
      stiffnessName
    );
    const standardDamping = requireObjectProperty(
      corpus,
      "StandardMotionTokens",
      dampingName
    );
    const standardStiffness = requireObjectProperty(
      corpus,
      "StandardMotionTokens",
      stiffnessName
    );
    const value: MotionSpringSchemesValue = {
      expressive: {
        damping: evaluateDeclaration(expressiveDamping, corpus),
        kind: "spring",
        stiffness: evaluateDeclaration(expressiveStiffness, corpus),
      },
      kind: "motion-spring-schemes",
      standard: {
        damping: evaluateDeclaration(standardDamping, corpus),
        kind: "spring",
        stiffness: evaluateDeclaration(standardStiffness, corpus),
      },
    };
    const definitions = [
      expressiveDamping,
      expressiveStiffness,
      standardDamping,
      standardStiffness,
    ];

    tokens.push(
      makeDraft(
        "MotionSchemeKeyTokens",
        key.property,
        "spring",
        value,
        definitions.flatMap((declaration) =>
          declarationReferences(declaration, corpus)
        ),
        [
          sourceLocation(key, "key"),
          sourceLocation(expressiveDamping, "expressive-damping"),
          sourceLocation(expressiveStiffness, "expressive-stiffness"),
          sourceLocation(standardDamping, "standard-damping"),
          sourceLocation(standardStiffness, "standard-stiffness"),
        ],
        keyIdFrom(key, corpus, "motion-scheme")
      )
    );
  }

  return tokens;
};

const systemLeafTokens = (corpus: TokenCorpus): TokenDraft[] => {
  const tokens: TokenDraft[] = [];

  for (const declaration of corpus.declarations) {
    if (declaration.objectName === null) {
      continue;
    }

    if (
      declaration.objectName === "TypeScaleTokens" ||
      declaration.objectName === "MotionTokens" ||
      declaration.objectName === "ElevationTokens" ||
      declaration.objectName === "StateTokens" ||
      (declaration.objectName === "ShapeTokens" &&
        declaration.property.startsWith("CornerValue"))
    ) {
      tokens.push(simpleToken(declaration, corpus));
    }
  }

  return tokens;
};

const referenceTokens = (corpus: TokenCorpus): TokenDraft[] =>
  corpus.declarations
    .filter(
      (declaration) =>
        declaration.objectName === "PaletteTokens" ||
        declaration.objectName === "TypefaceTokens"
    )
    .map((declaration) => simpleToken(declaration, corpus));

const componentTokens = (corpus: TokenCorpus): TokenDraft[] =>
  corpus.declarations
    .filter(
      (declaration) =>
        declaration.objectName !== null &&
        !systemObjectNames.has(declaration.objectName)
    )
    .map((declaration) => simpleToken(declaration, corpus));

const supplementTokens = (registries: ReferenceRegistries): TokenDraft[] =>
  registries.supplement.map((entry) => {
    const draft: TokenDraft = {
      customProperty: customPropertyName(entry.name),
      family: tokenFamily(entry.name),
      name: entry.name,
      origin: "behavior-reference",
      provenance: entry.provenance,
      references: [],
      resolvedReferences: [],
      sources: [],
      type: entry.type,
      typedName: typedTokenName(entry.name),
      unit: entry.unit,
      value: entry.value,
    };

    return draft;
  });

const attachResolvedReferences = (tokens: readonly TokenDraft[]): void => {
  const byName = new Map<string, TokenDraft>();

  for (const token of tokens) {
    if (byName.has(token.name)) {
      throw new Error(`duplicate canonical token name ${token.name}`);
    }

    byName.set(token.name, token);
  }

  for (const token of tokens) {
    for (const reference of token.references) {
      if (!byName.has(reference)) {
        throw new Error(`${token.name} references missing token ${reference}`);
      }
    }
  }

  const memo = new Map<string, ReadonlySet<string>>();
  const inProgress = new Set<string>();

  const closureFor = (name: string): ReadonlySet<string> => {
    const remembered = memo.get(name);

    if (remembered !== undefined) {
      return remembered;
    }

    if (inProgress.has(name)) {
      throw new Error(`cyclic canonical token reference at ${name}`);
    }

    const token = byName.get(name);

    if (token === undefined) {
      throw new Error(`missing canonical token ${name}`);
    }

    inProgress.add(name);
    const closure = new Set<string>();

    for (const reference of token.references) {
      closure.add(reference);

      for (const transitive of closureFor(reference)) {
        closure.add(transitive);
      }
    }

    inProgress.delete(name);
    memo.set(name, closure);
    return closure;
  };

  for (const token of tokens) {
    token.resolvedReferences = [...closureFor(token.name)].toSorted(
      compareStrings
    );
  }
};

// Kotlin declarations without an explicit type annotation fall back to
// "number" in rule-based inference, so tokens holding shape, dimension, or
// corner-size values are retyped here from the resolved value, following
// references to the target token's type.
const refineInferredTypes = (tokens: readonly TokenDraft[]): void => {
  const byName = new Map<string, TokenDraft>();

  for (const token of tokens) {
    byName.set(token.name, token);
  }

  const memo = new Map<string, TokenValueType>();
  const inProgress = new Set<string>();

  const typeForValue = (value: unknown): TokenValueType => {
    if (!isRecordValue(value) || typeof value.kind !== "string") {
      return "number";
    }

    if (value.kind === "reference" && typeof value.target === "string") {
      const target = byName.get(value.target);

      return target === undefined ? "number" : typeForToken(target);
    }

    if (value.kind === "elvis") {
      for (const branch of [value.value, value.fallback]) {
        const branchType = typeForValue(branch);

        if (branchType !== "number") {
          return branchType;
        }
      }

      return "number";
    }

    return tokenValueTypeForResolvedKind(value.kind) ?? "number";
  };

  const typeForToken = (token: TokenDraft): TokenValueType => {
    if (token.type !== "number") {
      return token.type;
    }

    const remembered = memo.get(token.name);

    if (remembered !== undefined) {
      return remembered;
    }

    if (inProgress.has(token.name)) {
      return token.type;
    }

    inProgress.add(token.name);
    const refined = typeForValue(token.value);
    inProgress.delete(token.name);
    memo.set(token.name, refined);
    return refined;
  };

  for (const token of tokens) {
    token.type = typeForToken(token);
  }
};

const isRecordValue = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const sortedTokens = (tokens: readonly TokenDraft[]): TokenDraft[] =>
  [...tokens].toSorted((first, second) =>
    compareStrings(first.name, second.name)
  );

const typedNamesArtifact = (tokens: readonly TokenDraft[]): string =>
  stableArrayJson(
    "names",
    sortedTokens(tokens).map((token) => ({
      customProperty: token.customProperty,
      family: token.family,
      name: token.name,
      type: token.type,
      typedName: token.typedName,
    }))
  );

const tokensArtifact = (tokens: readonly TokenDraft[]): string =>
  stableArrayJson("tokens", sortedTokens(tokens));

export const emitIntakeArtifacts = (
  corpus: TokenCorpus,
  source: PinnedTokenSource,
  registries: ReferenceRegistries
): EmissionResult => {
  const unknownForms = validateTokenForms(corpus);

  if (unknownForms.length > 0) {
    throw new Error(
      `unknown token forms (${String(unknownForms.length)}):\n${unknownForms.join("\n")}`
    );
  }

  const reference = sortedTokens(referenceTokens(corpus));
  const system = sortedTokens([
    ...colorRoleTokens(corpus),
    ...shapeRoleTokens(corpus),
    ...typographyRoleTokens(corpus),
    ...motionSpringTokens(corpus),
    ...systemLeafTokens(corpus),
  ]);
  const component = sortedTokens(componentTokens(corpus));
  const supplemental = supplementTokens(registries);
  const allTokens = [...reference, ...system, ...component, ...supplemental];

  attachResolvedReferences(allTokens);
  refineInferredTypes(allTokens);

  for (const token of supplemental) {
    let target = component;

    if (token.family === "ref") {
      target = reference;
    } else if (token.family === "sys") {
      target = system;
    }

    target.push(token);
    target.sort((first, second) => compareStrings(first.name, second.name));
  }

  const parsedByPath = new Map(corpus.files.map((file) => [file.path, file]));
  const sourceManifest = {
    formatVersion: 1,
    files: source.files.map((file) => {
      const parsed = parsedByPath.get(file.path);

      return {
        bytes: file.bytes,
        declarations: parsed?.declarations.length ?? 0,
        objects: parsed?.objects.map((object) => object.name) ?? [],
        path: file.path,
        sha256: file.sha256,
        valueClasses:
          parsed?.valueClasses.map((valueClass) => valueClass.name) ?? [],
        version: parsed?.version ?? null,
      };
    }),
    source: {
      aggregateSha256: source.aggregateSha256,
      commit: source.commit,
      directory: source.directory,
      fileCount: source.files.length,
      repository: source.repository,
      tree: source.tree,
    },
  };
  const counts: EmissionCounts = {
    componentTokens: component.length,
    declarations: corpus.declarations.length,
    deviations: registries.deviations.length,
    outputTokens: allTokens.length,
    referenceTokens: reference.length,
    sourceFiles: source.files.length,
    supplementTokens: supplemental.length,
    systemTokens: system.length,
    unknownTokenForms: unknownForms.length,
  };
  const index = {
    artifacts: [
      "comp-tokens.json",
      "index.json",
      "ref-tokens.json",
      "sources.json",
      "sys-tokens.json",
      "typed-names.json",
    ],
    counts,
    formatVersion: 1,
    source: {
      aggregateSha256: source.aggregateSha256,
      commit: source.commit,
      tree: source.tree,
    },
  };
  const artifactValues: [string, string][] = [
    ["comp-tokens.json", tokensArtifact(component)],
    ["index.json", stableJson(index)],
    ["ref-tokens.json", tokensArtifact(reference)],
    ["sources.json", stableJson(sourceManifest)],
    ["sys-tokens.json", tokensArtifact(system)],
    ["typed-names.json", typedNamesArtifact(allTokens)],
  ];

  return {
    artifacts: artifactValues.map(([artifactPath, content]) => ({
      content,
      path: artifactPath,
    })),
    counts,
  };
};
