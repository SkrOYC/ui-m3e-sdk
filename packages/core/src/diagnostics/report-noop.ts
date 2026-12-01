import { createDiagnosticReport } from "./catalog.js";
import type {
  DiagnosticCatalogEntry,
  DiagnosticDetails,
  DiagnosticReport,
} from "./catalog.js";

export const initializeDiagnostics = (): boolean => false;

export const registerFoundationCopy = (
  _copy: object,
  _source?: string
): boolean => false;

export const reportDiagnostic = (
  entry: DiagnosticCatalogEntry,
  details: DiagnosticDetails = {}
): DiagnosticReport => createDiagnosticReport(entry, false, details);
