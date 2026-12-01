const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const sortJsonObjectKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((entry) => sortJsonObjectKeys(entry));
  }

  if (!isRecord(value)) {
    return value;
  }

  const output: Record<string, unknown> = {};

  for (const key of Object.keys(value).toSorted((first, second) =>
    first.localeCompare(second)
  )) {
    output[key] = sortJsonObjectKeys(value[key]);
  }

  return output;
};

export const stableJson = (value: unknown): string =>
  `${JSON.stringify(sortJsonObjectKeys(value), null, 2)}\n`;

export const stableArrayJson = (
  arrayName: string,
  values: readonly unknown[]
): string => {
  if (values.length === 0) {
    return `{\n  "formatVersion": 1,\n  ${JSON.stringify(arrayName)}: []\n}\n`;
  }

  const entries = values
    .map((value) => `    ${JSON.stringify(sortJsonObjectKeys(value))}`)
    .join(",\n");

  return `{\n  "formatVersion": 1,\n  ${JSON.stringify(arrayName)}: [\n${entries}\n  ]\n}\n`;
};
