import type {
  DiagnosticDetails,
  DiagnosticId,
  DiagnosticReport,
} from "./catalog.js";

export const initializeDiagnostics = (): boolean => false;

export const registerFoundationCopy = (
  _copy: object,
  _source?: string
): boolean => false;

// Production reporting is a no-op by contract: no catalog lookup, no message
// formatting, no report object.
export const reportDiagnostic = (
  _id: DiagnosticId,
  _details?: DiagnosticDetails
): DiagnosticReport | undefined => undefined;
