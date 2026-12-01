import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  registerFoundationCopy,
  registerLibraryCoreCopy,
  reportDiagnostic,
  reportFoundationVersion,
} from "./development-reporting";
import { lookupDiagnostic } from "./index";
import { diagnosticsPageRegistryKey } from "./page-registry";

const createAgent = (): null => null;
const duplicateCreateAgent = (): null => null;

const silenceConsole = (): void => {
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.spyOn(console, "info").mockReturnValue(undefined);
  vi.spyOn(console, "warn").mockReturnValue(undefined);
};

describe("development diagnostics reporting", () => {
  beforeEach(() => {
    Reflect.deleteProperty(globalThis, diagnosticsPageRegistryKey);
    silenceConsole();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, diagnosticsPageRegistryKey);
  });

  describe("duplicate-copy reporting", () => {
    it("reports a duplicate library core copy exactly once per page", () => {
      const firstCopy = { name: "first" };
      const secondCopy = { name: "second" };
      const thirdCopy = { name: "third" };

      registerLibraryCoreCopy(firstCopy, "first-copy");
      registerLibraryCoreCopy(firstCopy, "first-copy");
      expect(console.error).not.toHaveBeenCalled();

      registerLibraryCoreCopy(secondCopy, "second-copy");
      expect(console.error).toHaveBeenCalledOnce();
      expect(vi.mocked(console.error).mock.calls[0]?.[0]).toMatch(
        /library-core\.duplicate-copy[\s\S]*copyCount: 2/u
      );

      registerLibraryCoreCopy(thirdCopy, "third-copy");
      registerLibraryCoreCopy(secondCopy, "second-copy");
      expect(console.error).toHaveBeenCalledOnce();
    });

    it("reports a duplicate Foundation copy exactly once per page", () => {
      const agentModule = Object.freeze({ createAgent });

      registerFoundationCopy(createAgent, "library-core");
      registerFoundationCopy(agentModule, "adapter");
      registerFoundationCopy(createAgent, "adapter");
      expect(console.error).not.toHaveBeenCalled();

      registerFoundationCopy(duplicateCreateAgent, "adapter-copy");
      expect(console.error).toHaveBeenCalledOnce();
      expect(vi.mocked(console.error).mock.calls[0]?.[0]).toMatch(
        /foundation-library\.duplicate-copy[\s\S]*copyCount: 2/u
      );

      registerFoundationCopy(duplicateCreateAgent, "adapter-copy");
      expect(console.error).toHaveBeenCalledOnce();
    });

    it("uses severity-appropriate console output for development reports", () => {
      const entry = lookupDiagnostic("library-core.duplicate-copy");

      if (entry === undefined) {
        throw new Error("missing duplicate-core catalog entry");
      }

      const report = reportDiagnostic("library-core.duplicate-copy", {
        copyCount: 2,
      });

      expect(report?.emitted).toBeTruthy();
      expect(console.error).toHaveBeenCalledOnce();
      expect(vi.mocked(console.error).mock.calls[0]?.[0]).toMatch(
        new RegExp(entry.remediation, "u")
      );
    });
  });

  describe("Foundation Library version reporting", () => {
    it("does not report an in-range version", () => {
      expect([
        reportFoundationVersion("0.1.0-beta.17"),
        reportFoundationVersion("0.1.0"),
      ]).toStrictEqual([false, false]);
      expect(console.warn).not.toHaveBeenCalled();
    });

    it("reports an out-of-range version once with the installed version and range", () => {
      expect(reportFoundationVersion("0.2.0")).toBeTruthy();
      expect(console.warn).toHaveBeenCalledOnce();
      expect(vi.mocked(console.warn).mock.calls[0]?.[0]).toMatch(
        /foundation-library\.version-mismatch[\s\S]*compatibleRange: \^0\.1\.0-beta\.17[\s\S]*installedVersion: 0\.2\.0/u
      );

      expect(reportFoundationVersion("0.2.0")).toBeFalsy();
      expect(console.warn).toHaveBeenCalledOnce();
    });
  });
});
