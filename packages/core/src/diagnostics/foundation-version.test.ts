/// <reference types="node" />

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  compatibleFoundationRange,
  isCompatibleFoundationVersion,
} from "./foundation-version";

describe("Foundation Library version compatibility", () => {
  it("accepts versions inside the caret range", () => {
    const compatibleVersions = [
      "0.1.0-beta.17",
      "0.1.0-beta.18",
      "0.1.0-rc.1",
      "0.1.0",
      "0.1.1",
    ];

    for (const version of compatibleVersions) {
      expect(isCompatibleFoundationVersion(version)).toBeTruthy();
    }
  });

  it("rejects versions outside the range with prerelease ordering", () => {
    const incompatibleVersions = [
      "0.1.0-alpha.99",
      "0.1.0-beta.9",
      "0.1.0-beta.16",
      "0.1.1-beta.1",
      "0.2.0-beta.1",
      "0.2.0",
      "1.0.0",
      "not-a-version",
    ];

    for (const version of incompatibleVersions) {
      expect(isCompatibleFoundationVersion(version)).toBeFalsy();
    }
  });

  it("ignores build metadata in the installed version", () => {
    expect(isCompatibleFoundationVersion("0.1.0-beta.17+build.1")).toBeTruthy();
  });

  it("keeps the compatible range synchronized with peer metadata", () => {
    const workspaceRoot = new URL("../../../../", import.meta.url);
    const coreManifest = readFileSync(
      new URL("packages/core/package.json", workspaceRoot),
      "utf-8"
    );
    const workspaceManifest = readFileSync(
      new URL("pnpm-workspace.yaml", workspaceRoot),
      "utf-8"
    );

    expect(coreManifest).toMatch(
      /"peerDependencies":\s*\{\s*"@ui-sdk\/core": "catalog:peers"/u
    );

    const peersStart = workspaceManifest.indexOf("catalogs:\n  peers:");
    expect(peersStart).toBeGreaterThanOrEqual(0);

    const peersManifest = workspaceManifest.slice(peersStart);
    const peerRange = /^ {4}"@ui-sdk\/core": "(?<range>[^"]+)"$/mu.exec(
      peersManifest
    );

    expect(peerRange?.groups?.range).toBe(compatibleFoundationRange);
  });
});
