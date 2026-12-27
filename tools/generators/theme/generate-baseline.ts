/// <reference types="node" />

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import type {
  ReferenceIndex,
  ReferenceToken,
  SystemToken,
} from "../../../packages/core/src/theme/reference-artifacts.js";

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const property = (value: unknown, key: string): unknown =>
  isObjectRecord(value) ? value[key] : undefined;
const isOptionalString = (value: unknown): boolean =>
  value === undefined || typeof value === "string";
const isReferenceIndex = (value: unknown): value is ReferenceIndex => {
  const source = property(value, "source");

  return (
    typeof property(source, "aggregateSha256") === "string" &&
    typeof property(source, "commit") === "string" &&
    typeof property(source, "tree") === "string"
  );
};
const isReferenceToken = (value: unknown): value is ReferenceToken =>
  typeof property(value, "name") === "string" &&
  isObjectRecord(property(value, "value")) &&
  isOptionalString(property(property(value, "value"), "hex"));
const isSchemeReferenceValue = (value: unknown): boolean =>
  typeof property(value, "kind") === "string" &&
  isOptionalString(property(value, "target"));
const isSystemToken = (value: unknown): value is SystemToken => {
  const tokenValue = property(value, "value");

  return (
    typeof property(value, "name") === "string" &&
    typeof property(value, "type") === "string" &&
    isSchemeReferenceValue(property(tokenValue, "light")) &&
    isSchemeReferenceValue(property(tokenValue, "dark"))
  );
};
const requireTokenArray = <T>(
  value: unknown,
  isToken: (candidate: unknown) => candidate is T,
  label: string
): readonly T[] => {
  const tokens = property(value, "tokens");

  if (!Array.isArray(tokens)) {
    throw new TypeError(`${label} does not contain a token array`);
  }

  const narrowed: T[] = [];

  for (const token of tokens) {
    if (!isToken(token)) {
      throw new TypeError(`${label} contains a malformed token`);
    }

    narrowed.push(token);
  }

  return narrowed;
};
const requireColorSystemTokens = (
  value: unknown,
  label: string
): readonly SystemToken[] => {
  const tokens = property(value, "tokens");

  if (!Array.isArray(tokens)) {
    throw new TypeError(`${label} does not contain a token array`);
  }

  return requireTokenArray(
    {
      tokens: tokens.filter((token) => {
        const name = property(token, "name");

        return (
          property(token, "type") === "color" &&
          typeof name === "string" &&
          name.startsWith("md.sys.color.")
        );
      }),
    },
    isSystemToken,
    label
  );
};

const repositoryRoot = path.resolve(import.meta.dirname, "../../..");
const themeDirectory = path.join(
  repositoryRoot,
  "packages",
  "core",
  "src",
  "theme"
);
const generatedDirectory = path.join(
  repositoryRoot,
  "reference",
  "values",
  "generated"
);

const readJson = (fileName: string): unknown =>
  JSON.parse(readFileSync(path.join(generatedDirectory, fileName), "utf-8"));

const referenceIndexValue = readJson("index.json");

if (!isReferenceIndex(referenceIndexValue)) {
  throw new TypeError("index.json is not a valid reference index");
}

const referenceIndex = referenceIndexValue;
const referenceTokens = requireTokenArray(
  readJson("ref-tokens.json"),
  isReferenceToken,
  "ref-tokens.json"
);
const systemTokens = requireColorSystemTokens(
  readJson("sys-tokens.json"),
  "sys-tokens.json"
);

const referenceColors = new Map<string, string>();

for (const token of referenceTokens) {
  if (typeof token.value.hex === "string") {
    referenceColors.set(token.name, token.value.hex);
  }
}

const colorTokens = systemTokens.filter(
  (token) => token.type === "color" && token.name.startsWith("md.sys.color.")
);
const systemColors = new Map(
  colorTokens.map((token) => [token.name, token] as const)
);

const resolveSchemeColor = (
  name: string,
  scheme: "light" | "dark",
  seen: readonly string[] = []
): string => {
  if (seen.includes(name)) {
    throw new Error(`cyclic color reference: ${[...seen, name].join(" -> ")}`);
  }

  const referenceColor = referenceColors.get(name);

  if (referenceColor !== undefined) {
    return referenceColor;
  }

  const token = systemColors.get(name);

  if (token === undefined) {
    throw new Error(`unknown color reference: ${name}`);
  }

  const { kind, target } = token.value[scheme];

  if (kind !== "reference" || target === undefined) {
    throw new Error(`unsupported color value in ${name}`);
  }

  return resolveSchemeColor(target, scheme, [...seen, name]);
};

const roleNames = colorTokens.map((token) =>
  token.name.slice("md.sys.color.".length)
);
const light: Record<string, string> = {};
const dark: Record<string, string> = {};

for (const [index, token] of colorTokens.entries()) {
  const role = roleNames[index];

  if (role === undefined) {
    throw new Error("color role index is out of range");
  }

  light[role] = resolveSchemeColor(token.name, "light");
  dark[role] = resolveSchemeColor(token.name, "dark");
}

const output = `// Generated by generate-baseline.ts from reference/values/generated. Do not edit.
export const baselineReferenceProvenance: Readonly<{
  aggregateSha256: string;
  commit: string;
  tree: string;
}> = Object.freeze(${JSON.stringify(
  {
    aggregateSha256: referenceIndex.source.aggregateSha256,
    commit: referenceIndex.source.commit,
    tree: referenceIndex.source.tree,
  },
  null,
  2
)} as const);

export const themeColorRoles = ${JSON.stringify(roleNames, null, 2)} as const;

export const baselineColorRoles = ${JSON.stringify(
  { dark, light },
  null,
  2
)} as const;
`;

writeFileSync(path.join(themeDirectory, "baseline.generated.ts"), output);
