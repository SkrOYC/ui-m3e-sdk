import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");
const source = path.join(root, "skills");
const cli = path.join(root, "node_modules/skills/bin/cli.mjs");
const referenceLink = /\]\((?<file>references\/[^)]+\.md)\)/gu;

describe("The ui-m3e-sdk skill", () => {
  it("installs the public instructions and their references into a project", async () => {
    const project = await mkdtemp(path.join(tmpdir(), "ui-m3e-skill-"));
    try {
      await writeFile(path.join(project, "package.json"), '{"private":true}\n');
      execFileSync(
        process.execPath,
        [
          cli,
          "add",
          root,
          "--skill",
          "ui-m3e-sdk",
          "--agent",
          "codex",
          "--copy",
          "--yes",
        ],
        {
          cwd: project,
          timeout: 20_000,
          env: { ...process.env, DISABLE_TELEMETRY: "1" },
        }
      );

      const installed = path.join(project, ".agents/skills/ui-m3e-sdk");
      const installedFiles = await readdir(installed);
      expect(installedFiles.toSorted()).toStrictEqual([
        "SKILL.md",
        "references",
      ]);
      const skill = await readFile(path.join(installed, "SKILL.md"), "utf-8");
      await expect(
        readFile(path.join(source, "SKILL.md"), "utf-8")
      ).resolves.toBe(skill);

      const references = Array.from(
        skill.matchAll(referenceLink),
        (match) => match.groups?.file
      ).filter((file) => file !== undefined);
      expect(references).toStrictEqual([
        "references/composition.md",
        "references/theming.md",
        "references/building-blocks.md",
      ]);
      await Promise.all(
        references.map(async (file) => {
          const original = await readFile(path.join(source, file), "utf-8");
          await expect(
            readFile(path.join(installed, file), "utf-8")
          ).resolves.toBe(original);
        })
      );
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  }, 30_000);
});
