import {
  initializeDiagnostics,
  registerFoundationCopy as reportFoundationCopy,
  reportDiagnostic as reportInternalDiagnostic,
} from "#report";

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

// The identifier is the whole boundary: catalog lookup and message formatting
// happen inside the development reporter, so the production no-op resolves to
// `undefined` without touching the catalog.
export const reportDiagnostic = (
  id: DiagnosticId,
  details: DiagnosticDetails = {}
): DiagnosticReport | undefined => reportInternalDiagnostic(id, details);

export const registerFoundationCopy = (copy: object, source?: string): void => {
  reportFoundationCopy(copy, source);
};

initializeDiagnostics();
