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

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  diagnosticsCatalog,
  lookupDiagnostic,
  reportDiagnostic,
  uiM3eAttributePrefix,
} from "./index";

const silenceConsole = (): void => {
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.spyOn(console, "info").mockReturnValue(undefined);
  vi.spyOn(console, "warn").mockReturnValue(undefined);
};

describe("diagnostics catalog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("centralizes the working attribute prefix", () => {
    expect(uiM3eAttributePrefix).toBe("data-ui-m3e");
  });

  it("resolves every entry to a severity and actionable message", () => {
    silenceConsole();

    expect(diagnosticsCatalog).toHaveLength(7);

    for (const entry of diagnosticsCatalog) {
      expect(lookupDiagnostic(entry.id)).toBe(entry);
      expect(reportDiagnostic(entry.id)).toMatchObject({
        id: entry.id,
        message: `[${entry.id}] ${entry.summary} ${entry.remediation}`,
        remediation: entry.remediation,
        severity: entry.severity,
        summary: entry.summary,
      });
    }
  });

  it("lists component, dependency, and symbol reports", () => {
    expect(diagnosticsCatalog.map((entry) => entry.id)).toStrictEqual([
      "component.unknown-option-value",
      "button.text-toggle",
      "icon-button.missing-accessible-name",
      "library-core.duplicate-copy",
      "foundation-library.duplicate-copy",
      "foundation-library.version-mismatch",
      "symbol.load-failure",
    ]);
  });
});
