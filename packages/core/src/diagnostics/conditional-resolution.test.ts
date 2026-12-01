/// <reference types="node" />

import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

interface ProbeReport {
  readonly emitted: boolean;
  readonly id: string;
  readonly message: string;
  readonly remediation: string;
  readonly severity: string;
  readonly summary: string;
}

interface ConditionalProbeOutput {
  readonly prefix: string;
  readonly report: ProbeReport;
}

const corePackageRoot = fileURLToPath(new URL("../../", import.meta.url));
const diagnosticsDist = path.join(corePackageRoot, "dist", "diagnostics");

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isProbeReport = (value: unknown): value is ProbeReport =>
  isObjectRecord(value) &&
  typeof value.emitted === "boolean" &&
  typeof value.id === "string" &&
  typeof value.message === "string" &&
  typeof value.remediation === "string" &&
  typeof value.severity === "string" &&
  typeof value.summary === "string";

const parseConditionalProbeOutput = (
  stdout: string
): ConditionalProbeOutput => {
  const value: unknown = JSON.parse(stdout);

  if (
    !isObjectRecord(value) ||
    typeof value.prefix !== "string" ||
    !isProbeReport(value.report)
  ) {
    throw new Error("conditional probe produced an unexpected shape");
  }

  return { prefix: value.prefix, report: value.report };
};

const conditionalProbeScript = [
  'const diagnostics = await import("@ui-m3e-sdk/core/diagnostics");',
  'const report = diagnostics.reportDiagnostic("foundation-library.version-mismatch", { installedVersion: "probe" });',
  "console.log(JSON.stringify({ prefix: diagnostics.uiM3eAttributePrefix, report }));",
].join("\n");

const runConditionalProbe = (
  development: boolean
): ConditionalProbeOutput & { readonly stderr: string } => {
  const args = [
    ...(development ? ["--conditions=development"] : []),
    "--input-type=module",
    "--eval",
    conditionalProbeScript,
  ];
  const result = spawnSync(process.execPath, args, {
    cwd: corePackageRoot,
    encoding: "utf-8",
  });

  expect(result.status).toBe(0);
  expect(result.error).toBeUndefined();

  return {
    ...parseConditionalProbeOutput(result.stdout),
    stderr: result.stderr,
  };
};

const occurrences = (text: string, pattern: RegExp): number =>
  text.match(pattern)?.length ?? 0;

describe("built diagnostics conditional resolution", () => {
  it("uses the no-op reporter by default and the reporter with the development condition", () => {
    expect(existsSync(path.join(diagnosticsDist, "index.js"))).toBeTruthy();

    const production = runConditionalProbe(false);
    const development = runConditionalProbe(true);

    expect(production).toMatchObject({
      prefix: "data-ui-m3e",
      report: { emitted: false },
      stderr: "",
    });
    expect(development).toMatchObject({
      prefix: "data-ui-m3e",
      report: { emitted: true },
    });
    expect(development.stderr).toMatch(
      /foundation-library\.version-mismatch[\s\S]*installedVersion: probe/u
    );
    expect({
      id: development.report.id,
      message: development.report.message,
      remediation: development.report.remediation,
      severity: development.report.severity,
      summary: development.report.summary,
    }).toStrictEqual({
      id: production.report.id,
      message: production.report.message,
      remediation: production.report.remediation,
      severity: production.report.severity,
      summary: production.report.summary,
    });
  });

  it("keeps development implementation out of the default entry graph", () => {
    const diagnosticsEntry = readFileSync(
      path.join(diagnosticsDist, "index.js"),
      "utf-8"
    );
    const noopReporter = readFileSync(
      path.join(diagnosticsDist, "report-noop.js"),
      "utf-8"
    );

    expect(diagnosticsEntry).toContain('from "#report"');
    expect([
      diagnosticsEntry.includes("@ui-sdk/core"),
      diagnosticsEntry.includes("report-development"),
      noopReporter.includes("console."),
      noopReporter.includes("@ui-sdk/core"),
    ]).toStrictEqual([false, false, false, false]);
  });

  it("reports duplicate package copies once across real module copies", () => {
    const temporaryDirectory = mkdtempSync(
      path.join(tmpdir(), "ui-m3e-diagnostics-")
    );

    try {
      const firstCopy = path.join(temporaryDirectory, "core-first");
      const secondCopy = path.join(temporaryDirectory, "core-second");

      for (const copyRoot of [firstCopy, secondCopy]) {
        mkdirSync(copyRoot, { recursive: true });
        cpSync(
          path.join(corePackageRoot, "package.json"),
          path.join(copyRoot, "package.json")
        );
        cpSync(
          path.join(corePackageRoot, "dist"),
          path.join(copyRoot, "dist"),
          {
            recursive: true,
          }
        );
      }

      const require = createRequire(import.meta.url);
      const foundationPackageJson =
        require.resolve("@ui-sdk/core/package.json");
      const foundationRoot = realpathSync(path.dirname(foundationPackageJson));
      const uiSdkScope = path.join(
        temporaryDirectory,
        "node_modules",
        "@ui-sdk"
      );
      mkdirSync(uiSdkScope, { recursive: true });
      symlinkSync(foundationRoot, path.join(uiSdkScope, "core"), "dir");

      const firstDiagnosticsUrl = pathToFileURL(
        path.join(firstCopy, "dist", "diagnostics", "index.js")
      ).href;
      const secondDiagnosticsUrl = pathToFileURL(
        path.join(secondCopy, "dist", "diagnostics", "index.js")
      ).href;
      const duplicateProbe = [
        `const first = await import(${JSON.stringify(firstDiagnosticsUrl)});`,
        `const second = await import(${JSON.stringify(secondDiagnosticsUrl)});`,
        'const agentModule = await import("@ui-sdk/core/agent");',
        'first.registerFoundationCopy(agentModule, "probe-agent-module");',
        'first.registerFoundationCopy(agentModule.createAgent, "probe-agent-function");',
        'const duplicateFoundationCopy = { copy: "duplicate-foundation" };',
        'second.registerFoundationCopy(duplicateFoundationCopy, "duplicate-adapter");',
        'second.registerFoundationCopy(duplicateFoundationCopy, "duplicate-adapter");',
        'console.log("duplicate-probe-complete");',
      ].join("\n");
      const probePath = path.join(temporaryDirectory, "duplicate-probe.mjs");
      writeFileSync(probePath, duplicateProbe);

      const result = spawnSync(
        process.execPath,
        ["--conditions=development", probePath],
        { cwd: temporaryDirectory, encoding: "utf-8" }
      );

      expect(result.status).toBe(0);
      expect(result.error).toBeUndefined();
      expect(result.stdout).toContain("duplicate-probe-complete");
      expect(occurrences(result.stderr, /library-core\.duplicate-copy/gu)).toBe(
        1
      );
      expect(
        occurrences(result.stderr, /foundation-library\.duplicate-copy/gu)
      ).toBe(1);
    } finally {
      rmSync(temporaryDirectory, { force: true, recursive: true });
    }
  });
});
