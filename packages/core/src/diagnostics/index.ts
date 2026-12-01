import {
  initializeDiagnostics,
  registerFoundationCopy as reportFoundationCopy,
  reportDiagnostic as reportInternalDiagnostic,
} from "#report";

import { lookupDiagnostic } from "./catalog.js";
import type {
  DiagnosticDetails,
  DiagnosticId,
  DiagnosticReport,
} from "./catalog.js";

export {
  diagnosticsCatalog,
  formatDiagnosticMessage,
  lookupDiagnostic,
} from "./catalog.js";
export type {
  DiagnosticCatalogEntry,
  DiagnosticDetails,
  DiagnosticId,
  DiagnosticReport,
  DiagnosticSeverity,
} from "./catalog.js";
export { uiM3eAttributePrefix } from "./prefix.js";

export const reportDiagnostic = (
  id: DiagnosticId,
  details: DiagnosticDetails = {}
): DiagnosticReport | undefined => {
  const entry = lookupDiagnostic(id);

  if (entry === undefined) {
    return undefined;
  }

  return reportInternalDiagnostic(entry, details);
};

export const registerFoundationCopy = (copy: object, source?: string): void => {
  reportFoundationCopy(copy, source);
};

initializeDiagnostics();
