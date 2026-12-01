export interface ReferenceIndex {
  readonly source: {
    readonly aggregateSha256: string;
    readonly commit: string;
    readonly tree: string;
  };
}

export interface ReferenceToken {
  readonly name: string;
  readonly value: { readonly hex?: string };
}

export interface SystemToken {
  readonly name: string;
  readonly type: string;
  readonly value: {
    readonly dark: { readonly kind: string; readonly target?: string };
    readonly light: { readonly kind: string; readonly target?: string };
  };
}

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const property = (value: unknown, key: string): unknown =>
  isObjectRecord(value) ? value[key] : undefined;

const isOptionalString = (value: unknown): boolean =>
  value === undefined || typeof value === "string";

export const isReferenceIndex = (value: unknown): value is ReferenceIndex => {
  const source = property(value, "source");

  return (
    typeof property(source, "aggregateSha256") === "string" &&
    typeof property(source, "commit") === "string" &&
    typeof property(source, "tree") === "string"
  );
};

export const isReferenceToken = (value: unknown): value is ReferenceToken =>
  typeof property(value, "name") === "string" &&
  isObjectRecord(property(value, "value")) &&
  isOptionalString(property(property(value, "value"), "hex"));

const isSchemeReferenceValue = (value: unknown): boolean =>
  typeof property(value, "kind") === "string" &&
  isOptionalString(property(value, "target"));

export const isSystemToken = (value: unknown): value is SystemToken => {
  const tokenValue = property(value, "value");

  return (
    typeof property(value, "name") === "string" &&
    typeof property(value, "type") === "string" &&
    isSchemeReferenceValue(property(tokenValue, "light")) &&
    isSchemeReferenceValue(property(tokenValue, "dark"))
  );
};

export const requireTokenArray = <T>(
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

export const requireColorSystemTokens = (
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
