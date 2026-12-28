import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadTaskFixtures, parseTaskFixture } from "./fixture.ts";

const fixturesDirectory = path.join(import.meta.dirname, "fixtures");
const root = path.resolve(import.meta.dirname, "../..");

const validFixture = (): Record<string, unknown> => ({
  acceptanceCriteria: ["Use public entrypoints.", "Check keyboard behavior."],
  category: "theming",
  id: "sample-task",
  prompt: "Theme the header region.",
  proseFiles: ["CLAUDE.md", "skills/SKILL.md"],
  provenance: "MEW-U007 fixture provenance",
  title: "Theme a region",
});

describe("task fixtures", () => {
  it("loads every repository fixture with existing prose files", async () => {
    const fixtures = await loadTaskFixtures(fixturesDirectory);
    expect(fixtures.map((fixture) => fixture.id)).toStrictEqual([
      "building-block-custom-control",
      "coding-boundaries-and-timers",
      "compose-dialog",
      "theme-brand-region",
    ]);
    const fileChecks = await Promise.all(
      fixtures
        .flatMap((fixture) => fixture.proseFiles)
        .map(async (file) => {
          const info = await stat(path.join(root, file));
          return info.isFile();
        })
    );
    expect(fileChecks.every(Boolean)).toBeTruthy();
  });

  it("parses a complete fixture", () => {
    const fixture = parseTaskFixture(validFixture(), "sample-task.json");
    expect(fixture.id).toBe("sample-task");
    expect(fixture.proseFiles).toStrictEqual(["CLAUDE.md", "skills/SKILL.md"]);
    expect(fixture.acceptanceCriteria).toStrictEqual([
      "Use public entrypoints.",
      "Check keyboard behavior.",
    ]);
  });

  it.each([
    ["a non-object", null, "expected a JSON object"],
    ["a missing field", {}, "id must be a non-empty string"],
    [
      "a non-slug id",
      { ...validFixture(), id: "Bad_ID" },
      "id must be a lowercase kebab-case slug",
    ],
    [
      "an empty title",
      { ...validFixture(), title: " " },
      "title must be a non-empty string",
    ],
    [
      "a non-string prompt",
      { ...validFixture(), prompt: 4 },
      "prompt must be a non-empty string",
    ],
    [
      "an unknown field",
      { ...validFixture(), unexpected: true },
      "unknown field unexpected",
    ],
    [
      "an empty prose list",
      { ...validFixture(), proseFiles: [] },
      "proseFiles must be a non-empty array",
    ],
    [
      "a traversal prose path",
      { ...validFixture(), proseFiles: ["../package.json"] },
      "proseFiles contains an unsafe path: ../package.json",
    ],
    [
      "an unsupported prose path",
      { ...validFixture(), proseFiles: ["README.md"] },
      "proseFiles path is outside CLAUDE.md",
    ],
    [
      "duplicate prose paths",
      { ...validFixture(), proseFiles: ["CLAUDE.md", "CLAUDE.md"] },
      "proseFiles contains duplicate value CLAUDE.md",
    ],
    [
      "an empty acceptance list",
      { ...validFixture(), acceptanceCriteria: [] },
      "acceptanceCriteria must be a non-empty array",
    ],
    [
      "an empty acceptance entry",
      { ...validFixture(), acceptanceCriteria: [""] },
      "acceptanceCriteria entries must be non-empty strings",
    ],
  ] as const)("rejects %s", (_label, raw, message) => {
    expect(() => parseTaskFixture(raw, "invalid.json")).toThrow(message);
  });

  it("rejects fixture files whose name disagrees with their id", async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), "ui-m3e-eval-fixtures-")
    );
    try {
      await writeFile(
        path.join(directory, "wrong-name.json"),
        JSON.stringify(validFixture())
      );
      await expect(loadTaskFixtures(directory)).rejects.toThrow(
        "expected file name sample-task.json"
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("rejects malformed fixture JSON", async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), "ui-m3e-eval-fixtures-")
    );
    try {
      await writeFile(path.join(directory, "sample-task.json"), "{");
      await expect(loadTaskFixtures(directory)).rejects.toThrow(
        "Could not parse task fixture"
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});
