import { readFile } from "node:fs/promises";
import path from "node:path";

import type { TokenValueType } from "./token-names.ts";

export interface SupplementProvenance {
  readonly evidence: string;
  readonly kind: "behavior-reference";
  readonly retrievedAt: string;
  readonly url: string;
}

export interface SupplementValue {
  readonly name: string;
  readonly provenance: SupplementProvenance;
  readonly reason: string;
  readonly type: TokenValueType;
  readonly unit: string | null;
  readonly value: unknown;
}

export interface DeviationEntry {
  readonly id: string;
  readonly name: string;
  readonly reason: string;
  readonly status: "active" | "resolved";
  readonly value: unknown;
}

export interface ReferenceRegistries {
  readonly deviations: readonly DeviationEntry[];
  readonly supplement: readonly SupplementValue[];
}

const tokenValueTypeNames = [
  "color",
  "corner-size",
  "dimension",
  "duration",
  "easing",
  "font-family",
  "font-weight",
  "number",
  "opacity",
  "shape",
  "spring",
  "typography",
];

const isTokenValueType = (value: unknown): value is TokenValueType =>
  typeof value === "string" &&
  tokenValueTypeNames.some((type) => type === value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const requireKeys = (
  value: Record<string, unknown>,
  allowedKeys: readonly string[],
  label: string
): void => {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      throw new Error(`${label} has unsupported key ${key}`);
    }
  }
};

const requireString = (
  value: Record<string, unknown>,
  key: string,
  label: string
): string => {
  const field = value[key];

  if (!nonEmptyString(field)) {
    throw new Error(`${label} requires a non-empty string ${key}`);
  }

  return field;
};

const validateSupplementEntry = (
  value: unknown,
  index: number
): SupplementValue => {
  const label = `reference/supplement.json values[${String(index)}]`;

  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  requireKeys(
    value,
    ["name", "provenance", "reason", "type", "unit", "value"],
    label
  );
  const name = requireString(value, "name", label);

  if (!/^md\.(?:comp|ref|sys)\.[a-z0-9][a-z0-9.-]*$/u.test(name)) {
    throw new Error(
      `${label} name must use the md.comp, md.ref, or md.sys token form`
    );
  }

  const { provenance, type, unit } = value;

  if (!isTokenValueType(type)) {
    throw new Error(`${label} has unsupported token type ${String(type)}`);
  }

  if (unit !== null && typeof unit !== "string") {
    throw new Error(`${label} unit must be a string or null`);
  }

  if (!isRecord(provenance)) {
    throw new Error(`${label} provenance must be an object`);
  }

  requireKeys(
    provenance,
    ["evidence", "kind", "retrievedAt", "url"],
    `${label} provenance`
  );

  if (provenance.kind !== "behavior-reference") {
    throw new Error(
      `${label} provenance must be the behavior reference; other origins belong in reference/deviations.json`
    );
  }

  const retrievedAt = requireString(
    provenance,
    "retrievedAt",
    `${label} provenance`
  );

  if (!/^\d{4}-\d{2}-\d{2}$/u.test(retrievedAt)) {
    throw new Error(`${label} provenance retrievedAt must use YYYY-MM-DD`);
  }

  if (!Object.hasOwn(value, "value")) {
    throw new Error(`${label} requires value`);
  }

  return {
    name,
    provenance: {
      evidence: requireString(provenance, "evidence", `${label} provenance`),
      kind: "behavior-reference",
      retrievedAt,
      url: requireString(provenance, "url", `${label} provenance`),
    },
    reason: requireString(value, "reason", label),
    type,
    unit,
    value: value.value,
  };
};

const validateDeviationEntry = (
  value: unknown,
  index: number
): DeviationEntry => {
  const label = `reference/deviations.json deviations[${String(index)}]`;

  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  requireKeys(value, ["id", "name", "reason", "status", "value"], label);

  if (value.status !== "active" && value.status !== "resolved") {
    throw new Error(`${label} status must be active or resolved`);
  }

  if (!Object.hasOwn(value, "value")) {
    throw new Error(`${label} requires value, even when the value is null`);
  }

  return {
    id: requireString(value, "id", label),
    name: requireString(value, "name", label),
    reason: requireString(value, "reason", label),
    status: value.status,
    value: value.value,
  };
};

const validateSupplementFile = (value: unknown): SupplementValue[] => {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.values)) {
    throw new Error(
      "reference/supplement.json must be version 1 with a values array"
    );
  }

  const entries = value.values.map(validateSupplementEntry);
  const names = new Set<string>();

  for (const entry of entries) {
    if (names.has(entry.name)) {
      throw new Error(`duplicate supplement token ${entry.name}`);
    }

    names.add(entry.name);
  }

  return entries;
};

const validateDeviationsFile = (value: unknown): DeviationEntry[] => {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.deviations)
  ) {
    throw new Error(
      "reference/deviations.json must be version 1 with a deviations array"
    );
  }

  const entries = value.deviations.map(validateDeviationEntry);
  const ids = new Set<string>();

  for (const entry of entries) {
    if (ids.has(entry.id)) {
      throw new Error(`duplicate Deviation id ${entry.id}`);
    }

    ids.add(entry.id);
  }

  return entries;
};

const readJson = async (filePath: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8"));
  } catch (error) {
    if (error instanceof Error) {
      throw new TypeError(`${filePath}: ${error.message}`, { cause: error });
    }

    throw error;
  }
};

export const readReferenceRegistries = async (
  referenceRoot: string
): Promise<ReferenceRegistries> => {
  const supplement = validateSupplementFile(
    await readJson(path.join(referenceRoot, "supplement.json"))
  );
  const deviations = validateDeviationsFile(
    await readJson(path.join(referenceRoot, "deviations.json"))
  );

  return { deviations, supplement };
};
