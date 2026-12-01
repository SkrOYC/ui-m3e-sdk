import { createDiagnosticReport, lookupDiagnostic } from "./catalog.js";
import type {
  DiagnosticCatalogEntry,
  DiagnosticDetails,
  DiagnosticReport,
} from "./catalog.js";
import {
  compatibleFoundationRange,
  isCompatibleFoundationVersion,
} from "./foundation-version.js";
import {
  claimPageDiagnostic,
  isCopyIdentity,
  registerPageCopy,
} from "./page-registry.js";
import type { PageCopyKind, PageCopyRegistration } from "./page-registry.js";

export const reportDiagnostic = (
  entry: DiagnosticCatalogEntry,
  details: DiagnosticDetails = {}
): DiagnosticReport => {
  const report = createDiagnosticReport(entry, true, details);

  if (report.severity === "error") {
    console.error(report.message);
  } else if (report.severity === "warning") {
    console.warn(report.message);
  } else {
    console.info(report.message);
  }

  return report;
};

const duplicateDiagnosticId = (kind: PageCopyKind): string =>
  kind === "library-core"
    ? "library-core.duplicate-copy"
    : "foundation-library.duplicate-copy";

const reportDuplicateCopy = (
  kind: PageCopyKind,
  registration: PageCopyRegistration
): void => {
  if (!registration.reportDuplicate) {
    return;
  }

  const entry = lookupDiagnostic(duplicateDiagnosticId(kind));

  if (entry === undefined) {
    return;
  }

  reportDiagnostic(entry, {
    copyCount: registration.copyCount,
    seenBy:
      registration.sources.length > 0
        ? registration.sources.join(", ")
        : "unknown",
  });
};

export const registerLibraryCoreCopy = (
  copy: object,
  source?: string
): boolean => {
  if (!isCopyIdentity(copy)) {
    return false;
  }

  const registration = registerPageCopy("library-core", copy, source);
  reportDuplicateCopy("library-core", registration);

  return true;
};

const hasCreateAgent = (
  copy: object
): copy is object & { readonly createAgent: unknown } => "createAgent" in copy;

const canonicalFoundationCopy = (copy: object): object => {
  if (hasCreateAgent(copy) && typeof copy.createAgent === "function") {
    return copy.createAgent;
  }

  return copy;
};

export const registerFoundationCopy = (
  copy: object,
  source?: string
): boolean => {
  if (!isCopyIdentity(copy)) {
    return false;
  }

  const registration = registerPageCopy(
    "foundation-library",
    canonicalFoundationCopy(copy),
    source
  );
  reportDuplicateCopy("foundation-library", registration);

  return true;
};

export const reportFoundationVersion = (installedVersion: string): boolean => {
  if (isCompatibleFoundationVersion(installedVersion)) {
    return false;
  }

  if (!claimPageDiagnostic("foundation-library.version-mismatch")) {
    return false;
  }

  const entry = lookupDiagnostic("foundation-library.version-mismatch");

  if (entry === undefined) {
    return false;
  }

  reportDiagnostic(entry, {
    compatibleRange: compatibleFoundationRange,
    installedVersion,
  });

  return true;
};
