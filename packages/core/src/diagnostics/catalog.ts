/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { compatibleFoundationRange } from "./foundation-version.js";

export type DiagnosticSeverity = "error" | "warning" | "info";

export type DiagnosticId =
  | "button.text-toggle"
  | "component.unknown-option-value"
  | "icon-button.missing-accessible-name"
  | "foundation-library.duplicate-copy"
  | "foundation-library.version-mismatch"
  | "library-core.duplicate-copy"
  | "symbol.load-failure";

export interface DiagnosticCatalogEntry {
  readonly id: DiagnosticId;
  readonly severity: DiagnosticSeverity;
  readonly summary: string;
  readonly remediation: string;
}

export type DiagnosticDetailValue =
  | string
  | number
  | boolean
  | null
  | undefined;

export type DiagnosticDetails = Readonly<Record<string, DiagnosticDetailValue>>;

export interface DiagnosticReport {
  readonly id: DiagnosticId;
  readonly severity: DiagnosticSeverity;
  readonly summary: string;
  readonly remediation: string;
  readonly message: string;
  readonly emitted: boolean;
}

export const diagnosticsCatalog: readonly DiagnosticCatalogEntry[] = [
  {
    id: "component.unknown-option-value",
    severity: "warning",
    summary: "The supplied option value is unsupported. The default was used.",
    remediation: "Use a declared value for this option or omit it.",
  },
  {
    id: "button.text-toggle",
    severity: "warning",
    summary: "The text Button variant is an action button.",
    remediation:
      "Use the filled, elevated, tonal, or outlined variant for a toggle.",
  },
  {
    id: "icon-button.missing-accessible-name",
    severity: "warning",
    summary: "Icon Button needs an accessible name.",
    remediation:
      "Provide an aria-label or reference visible text with aria-labelledby.",
  },
  {
    id: "library-core.duplicate-copy",
    severity: "error",
    summary: "More than one copy of @ui-m3e-sdk/core is loaded on this page.",
    remediation:
      "Dedupe @ui-m3e-sdk/core so every library adapter resolves the same copy, then restart the development server.",
  },
  {
    id: "foundation-library.duplicate-copy",
    severity: "error",
    summary: "More than one copy of @ui-sdk/core is loaded on this page.",
    remediation:
      "Dedupe @ui-sdk/core so the library and every adapter resolve the same Foundation Library copy, then restart the development server.",
  },
  {
    id: "foundation-library.version-mismatch",
    severity: "warning",
    summary: `The installed Foundation Library version is outside the compatible range ${compatibleFoundationRange}.`,
    remediation:
      "Install a @ui-sdk/core version that satisfies the compatible range, or upgrade this library to a release verified against the installed Foundation Library.",
  },
  {
    id: "symbol.load-failure",
    severity: "warning",
    summary: "Material Symbol could not load.",
    remediation: "Check the symbol name and the generated symbol font request.",
  },
];

export const lookupDiagnostic = (
  id: string
): DiagnosticCatalogEntry | undefined =>
  diagnosticsCatalog.find((entry) => entry.id === id);

export const formatDiagnosticMessage = (
  entry: DiagnosticCatalogEntry,
  details: DiagnosticDetails = {}
): string => {
  const baseMessage = `[${entry.id}] ${entry.summary} ${entry.remediation}`;
  const renderedDetails: string[] = [];

  for (const [name, value] of Object.entries(details).toSorted(
    ([firstName], [secondName]) => firstName.localeCompare(secondName)
  )) {
    if (value !== undefined) {
      renderedDetails.push(`${name}: ${String(value)}`);
    }
  }

  if (renderedDetails.length === 0) {
    return baseMessage;
  }

  return `${baseMessage} Details: ${renderedDetails.join(", ")}`;
};

export const createDiagnosticReport = (
  entry: DiagnosticCatalogEntry,
  emitted: boolean,
  details: DiagnosticDetails = {}
): DiagnosticReport => ({
  emitted,
  id: entry.id,
  message: formatDiagnosticMessage(entry, details),
  remediation: entry.remediation,
  severity: entry.severity,
  summary: entry.summary,
});
