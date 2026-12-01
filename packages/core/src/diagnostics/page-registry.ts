export type PageCopyKind = "foundation-library" | "library-core";

export interface PageCopyRegistration {
  readonly alreadyRegistered: boolean;
  readonly copyCount: number;
  readonly duplicate: boolean;
  readonly reportDuplicate: boolean;
  readonly sources: readonly string[];
}

interface CopyRecord {
  readonly observers: Set<string>;
}

interface DiagnosticsPageRegistry {
  readonly copies: {
    readonly "foundation-library": Map<object, CopyRecord>;
    readonly "library-core": Map<object, CopyRecord>;
  };
  readonly reportedDiagnostics: Set<string>;
}

export const diagnosticsPageRegistryKey: symbol = Symbol.for(
  "@ui-m3e-sdk/core/diagnostics-registry@1"
);

export const isCopyIdentity = (value: unknown): value is object =>
  (typeof value === "object" && value !== null) || typeof value === "function";

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isStringSet = (value: unknown): value is Set<string> => {
  if (!(value instanceof Set)) {
    return false;
  }

  for (const item of value) {
    if (typeof item !== "string") {
      return false;
    }
  }

  return true;
};

const isCopyMap = (value: unknown): value is Map<object, CopyRecord> => {
  if (!(value instanceof Map)) {
    return false;
  }

  for (const [copy, record] of value.entries()) {
    if (!isCopyIdentity(copy) || !isObjectRecord(record)) {
      return false;
    }

    if (!isStringSet(record.observers)) {
      return false;
    }
  }

  return true;
};

const isDiagnosticsPageRegistry = (
  value: unknown
): value is DiagnosticsPageRegistry => {
  if (!isObjectRecord(value) || !isObjectRecord(value.copies)) {
    return false;
  }

  return (
    isCopyMap(value.copies["foundation-library"]) &&
    isCopyMap(value.copies["library-core"]) &&
    isStringSet(value.reportedDiagnostics)
  );
};

const createDiagnosticsPageRegistry = (): DiagnosticsPageRegistry => ({
  copies: {
    "foundation-library": new Map<object, CopyRecord>(),
    "library-core": new Map<object, CopyRecord>(),
  },
  reportedDiagnostics: new Set<string>(),
});

const diagnosticsPageRegistry = (): DiagnosticsPageRegistry => {
  const existing = Reflect.get(
    globalThis,
    diagnosticsPageRegistryKey
  ) as unknown;

  if (isDiagnosticsPageRegistry(existing)) {
    return existing;
  }

  const created = createDiagnosticsPageRegistry();
  Reflect.set(globalThis, diagnosticsPageRegistryKey, created);

  return created;
};

const copySources = (
  copies: ReadonlyMap<object, CopyRecord>
): readonly string[] => {
  const sources = new Set<string>();

  for (const record of copies.values()) {
    for (const observer of record.observers) {
      sources.add(observer);
    }
  }

  return [...sources].toSorted((first, second) => first.localeCompare(second));
};

export const registerPageCopy = (
  kind: PageCopyKind,
  copy: object,
  source?: string
): PageCopyRegistration => {
  const registry = diagnosticsPageRegistry();
  const copies = registry.copies[kind];
  const existing = copies.get(copy);

  if (existing !== undefined) {
    if (source !== undefined && source !== "") {
      existing.observers.add(source);
    }

    return {
      alreadyRegistered: true,
      copyCount: copies.size,
      duplicate: copies.size > 1,
      reportDuplicate: false,
      sources: copySources(copies),
    };
  }

  const observers = new Set<string>();

  if (source !== undefined && source !== "") {
    observers.add(source);
  }

  copies.set(copy, { observers });

  const duplicateReportKey = `duplicate:${kind}`;
  const reportDuplicate =
    copies.size > 1 && !registry.reportedDiagnostics.has(duplicateReportKey);

  if (reportDuplicate) {
    registry.reportedDiagnostics.add(duplicateReportKey);
  }

  return {
    alreadyRegistered: false,
    copyCount: copies.size,
    duplicate: copies.size > 1,
    reportDuplicate,
    sources: copySources(copies),
  };
};

export const claimPageDiagnostic = (reportKey: string): boolean => {
  const registry = diagnosticsPageRegistry();

  if (registry.reportedDiagnostics.has(reportKey)) {
    return false;
  }

  registry.reportedDiagnostics.add(reportKey);

  return true;
};
