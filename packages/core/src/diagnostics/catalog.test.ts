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

    expect(diagnosticsCatalog).toHaveLength(5);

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

  it("seeds the copy and version reports this milestone owns", () => {
    expect(diagnosticsCatalog.map((entry) => entry.id)).toStrictEqual([
      "button.text-toggle",
      "icon-button.missing-accessible-name",
      "library-core.duplicate-copy",
      "foundation-library.duplicate-copy",
      "foundation-library.version-mismatch",
    ]);
  });
});
