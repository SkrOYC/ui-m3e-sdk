import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { inspectCss } from "./css-checker.ts";
import type { CssDiagnostic } from "./css-checker.ts";
import { uiM3eAttributePrefix } from "./styles-contract.ts";

const ignoredDirectoryNames = new Set([
  ".devenv",
  ".git",
  ".svelte-kit",
  ".worktrees",
  "build",
  "coverage",
  "dist",
  "generated",
  "node_modules",
  "out",
]);

const collectCssFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const collected = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (ignoredDirectoryNames.has(entry.name)) {
          return [];
        }

        return await collectCssFiles(entryPath);
      }

      if (entry.isFile() && entry.name.endsWith(".css")) {
        return [entryPath];
      }

      return [];
    })
  );

  return collected.flat();
};

const posixPath = (filePath: string): string =>
  filePath.split(path.sep).join("/");

const generatedCss = (relativePath: string): boolean =>
  relativePath.split("/").includes("generated") ||
  relativePath.endsWith(".generated.css");

const inspectFile = async (
  root: string,
  filePath: string
): Promise<CssDiagnostic[]> => {
  const source = await readFile(filePath, "utf-8");
  const relativePath = posixPath(path.relative(root, filePath));

  return inspectCss(source, relativePath, uiM3eAttributePrefix);
};

const root = process.cwd();
const cssFiles = await collectCssFiles(path.join(root, "packages"));
const authoredFiles = cssFiles
  .filter((filePath) => !generatedCss(posixPath(path.relative(root, filePath))))
  .toSorted((first, second) => first.localeCompare(second));
const diagnosticGroups = await Promise.all(
  authoredFiles.map(async (filePath) => await inspectFile(root, filePath))
);
const diagnostics = diagnosticGroups.flat();

if (diagnostics.length === 0) {
  console.log(`css lint passed for ${String(authoredFiles.length)} files`);
} else {
  for (const diagnostic of diagnostics) {
    console.error(
      `${diagnostic.path}:${String(diagnostic.line)}:${String(diagnostic.column)} ${diagnostic.message}`
    );
  }

  process.exitCode = 1;
}
