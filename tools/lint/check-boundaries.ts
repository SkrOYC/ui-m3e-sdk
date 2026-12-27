import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

interface BoundaryDiagnostic {
  readonly column: number;
  readonly line: number;
  readonly message: string;
  readonly path: string;
}

interface ImportSpecifier {
  readonly column: number;
  readonly line: number;
  readonly value: string;
}

interface WorkspacePackage {
  readonly directoryName: string;
  readonly exportKeys: readonly string[];
  readonly name: string;
  readonly root: string;
}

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

const sourceExtensions = new Set([".js", ".mjs", ".svelte", ".ts", ".tsx"]);
const identifierStartPattern = /[A-Za-z_$]/u;
const identifierPartPattern = /[A-Za-z0-9_$]/u;
const whitespacePattern = /\s/u;
const scriptBlockPattern = /<script\b[^>]*>(?<content>[\s\S]*?)<\/script>/giu;

const posixPath = (filePath: string): string =>
  filePath.split(path.sep).join("/");

const positionAt = (
  source: string,
  index: number
): { readonly column: number; readonly line: number } => {
  const before = source.slice(0, index);

  return {
    column: index - before.lastIndexOf("\n"),
    line: before.split("\n").length,
  };
};

const collectSourceFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const collected = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (ignoredDirectoryNames.has(entry.name)) {
          return [];
        }

        return await collectSourceFiles(entryPath);
      }

      if (
        entry.isFile() &&
        sourceExtensions.has(path.extname(entry.name).toLowerCase())
      ) {
        return [entryPath];
      }

      return [];
    })
  );

  return collected.flat();
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readWorkspacePackages = async (
  packagesRoot: string
): Promise<Map<string, WorkspacePackage>> => {
  const entries = await readdir(packagesRoot, { withFileTypes: true });
  const packages = new Map<string, WorkspacePackage>();
  await Promise.all(
    entries
      .filter(
        (entry) => entry.isDirectory() && !ignoredDirectoryNames.has(entry.name)
      )
      .map(async (entry) => {
        const packageRoot = path.join(packagesRoot, entry.name);
        const manifestSource = await readFile(
          path.join(packageRoot, "package.json"),
          "utf-8"
        );
        const manifest: unknown = JSON.parse(manifestSource);

        if (!isRecord(manifest) || typeof manifest.name !== "string") {
          return;
        }

        packages.set(entry.name, {
          directoryName: entry.name,
          exportKeys: isRecord(manifest.exports)
            ? Object.keys(manifest.exports)
            : [],
          name: manifest.name,
          root: packageRoot,
        });
      })
  );

  return packages;
};

const skipComment = (source: string, index: number): number | undefined => {
  if (source[index] !== "/") {
    return undefined;
  }

  if (source[index + 1] === "/") {
    const newline = source.indexOf("\n", index + 2);
    return newline === -1 ? source.length : newline + 1;
  }

  if (source[index + 1] === "*") {
    const commentEnd = source.indexOf("*/", index + 2);
    return commentEnd === -1 ? source.length : commentEnd + 2;
  }

  return undefined;
};

const skipTrivia = (source: string, start: number): number => {
  let index = start;

  while (index < source.length) {
    const afterComment = skipComment(source, index);

    if (afterComment !== undefined) {
      index = afterComment;
    } else if (whitespacePattern.test(source[index])) {
      index += 1;
    } else {
      break;
    }
  }

  return index;
};

const readQuotedString = (
  source: string,
  start: number
): { readonly end: number; readonly value: string } | undefined => {
  const quote = source[start];

  if (quote !== '"' && quote !== "'") {
    return undefined;
  }

  let index = start + 1;
  let value = "";

  while (index < source.length) {
    const char = source[index];

    if (char === "\\") {
      value += source[index + 1] ?? "";
      index += 2;
      continue;
    }

    if (char === quote) {
      return { end: index + 1, value };
    }

    if (char === "\n") {
      return undefined;
    }

    value += char;
    index += 1;
  }

  return undefined;
};

const skipTemplateLiteral = (source: string, start: number): number => {
  let index = start + 1;

  while (index < source.length) {
    const char = source[index];

    if (char === "\\") {
      index += 2;
    } else if (char === "`") {
      return index + 1;
    } else if (char === "$" && source[index + 1] === "{") {
      let depth = 1;
      index += 2;

      while (index < source.length && depth > 0) {
        const inner = source[index];

        if (inner === '"' || inner === "'") {
          const literal = readQuotedString(source, index);
          index = literal === undefined ? index + 1 : literal.end;
        } else if (inner === "`") {
          index = skipTemplateLiteral(source, index);
        } else if (inner === "/") {
          const afterComment = skipComment(source, index);
          index = afterComment ?? index + 1;
        } else if (inner === "{") {
          depth += 1;
          index += 1;
        } else if (inner === "}") {
          depth -= 1;
          index += 1;
        } else {
          index += 1;
        }
      }
    } else {
      index += 1;
    }
  }

  return source.length;
};

const readSpecifierAfter = (
  source: string,
  word: string,
  wordEnd: number
):
  | { readonly end: number; readonly position: number; readonly value: string }
  | undefined => {
  const next = skipTrivia(source, wordEnd);

  if (word === "from") {
    const literal = readQuotedString(source, next);
    return literal === undefined
      ? undefined
      : { end: literal.end, position: next, value: literal.value };
  }

  const argumentStart =
    source[next] === "(" ? skipTrivia(source, next + 1) : next;
  const literal = readQuotedString(source, argumentStart);

  return literal === undefined
    ? undefined
    : { end: literal.end, position: argumentStart, value: literal.value };
};

const scanImportSpecifiers = (source: string): ImportSpecifier[] => {
  const specifiers: ImportSpecifier[] = [];
  let index = 0;
  let previousSignificant = "";

  const record = (positionIndex: number, value: string): void => {
    const position = positionAt(source, positionIndex);
    specifiers.push({ column: position.column, line: position.line, value });
  };

  while (index < source.length) {
    const char = source[index];
    const afterComment = skipComment(source, index);

    if (afterComment !== undefined) {
      index = afterComment;
      continue;
    }

    if (char === '"' || char === "'") {
      const literal = readQuotedString(source, index);
      index = literal === undefined ? index + 1 : literal.end;
      previousSignificant = '"';
      continue;
    }

    if (char === "`") {
      index = skipTemplateLiteral(source, index);
      previousSignificant = "`";
      continue;
    }

    if (identifierStartPattern.test(char)) {
      let end = index + 1;

      while (end < source.length && identifierPartPattern.test(source[end])) {
        end += 1;
      }

      const word = source.slice(index, end);

      if (
        previousSignificant !== "." &&
        (word === "from" || word === "import")
      ) {
        const specifier = readSpecifierAfter(source, word, end);

        if (specifier !== undefined) {
          record(specifier.position, specifier.value);
          index = specifier.end;
          previousSignificant = '"';
          continue;
        }
      }

      previousSignificant = word.at(-1) ?? char;
      index = end;
      continue;
    }

    if (!whitespacePattern.test(char)) {
      previousSignificant = char;
    }

    index += 1;
  }

  return specifiers;
};

const maskSvelteSource = (source: string): string => {
  let masked = "";
  let cursor = 0;

  for (const match of source.matchAll(scriptBlockPattern)) {
    const content = match.groups?.content ?? "";
    const contentStart = match.index + match[0].indexOf(">") + 1;
    const contentEnd = contentStart + content.length;

    masked += source.slice(cursor, contentStart).replaceAll(/[^\n]/gu, " ");
    masked += content;
    cursor = contentEnd;
  }

  masked += source.slice(cursor).replaceAll(/[^\n]/gu, " ");

  return masked;
};

const isOutside = (parent: string, target: string): boolean => {
  const relative = path.relative(parent, target);

  return (
    path.isAbsolute(relative) ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`)
  );
};

const suggestedEntrypoint = (
  targetPackage: WorkspacePackage,
  targetPath: string
): string => {
  const relativeTarget = posixPath(
    path.relative(targetPackage.root, targetPath)
  );
  const withoutExtension = relativeTarget.replace(/\.[^./]+$/u, "");
  const withoutIndex = withoutExtension.endsWith("/index")
    ? withoutExtension.slice(0, -"/index".length)
    : withoutExtension;
  const sourceRelative = withoutIndex.startsWith("src/")
    ? withoutIndex.slice("src/".length)
    : withoutIndex;
  const segments = sourceRelative.split("/");
  const candidates = [sourceRelative, segments.at(-1), segments[0]].filter(
    (candidate): candidate is string =>
      candidate !== undefined && candidate.length > 0
  );

  for (const candidate of candidates) {
    if (targetPackage.exportKeys.includes(`./${candidate}`)) {
      return `${targetPackage.name}/${candidate}`;
    }
  }

  return targetPackage.name;
};

const inspectFile = async (
  root: string,
  packagesRoot: string,
  owner: WorkspacePackage,
  workspacePackages: Map<string, WorkspacePackage>,
  filePath: string
): Promise<BoundaryDiagnostic[]> => {
  const rawSource = await readFile(filePath, "utf-8");
  const source = filePath.endsWith(".svelte")
    ? maskSvelteSource(rawSource)
    : rawSource;
  const relativePath = posixPath(path.relative(root, filePath));
  const diagnostics: BoundaryDiagnostic[] = [];

  for (const specifier of scanImportSpecifiers(source)) {
    if (!specifier.value.startsWith(".")) {
      continue;
    }

    const [cleanSpecifier] = specifier.value.split(/[?#]/u);
    const resolved = path.resolve(path.dirname(filePath), cleanSpecifier);

    if (!isOutside(owner.root, resolved) || isOutside(packagesRoot, resolved)) {
      continue;
    }

    const [targetDirectory] = path
      .relative(packagesRoot, resolved)
      .split(path.sep);

    if (
      targetDirectory === undefined ||
      targetDirectory.length === 0 ||
      targetDirectory === owner.directoryName
    ) {
      continue;
    }

    const targetPackage = workspacePackages.get(targetDirectory);

    if (targetPackage === undefined) {
      continue;
    }

    diagnostics.push({
      column: specifier.column,
      line: specifier.line,
      message: `cross-package relative import "${specifier.value}" reaches into packages/${targetDirectory}. Import from the declared package entrypoint "${suggestedEntrypoint(targetPackage, resolved)}" instead.`,
      path: relativePath,
    });
  }

  return diagnostics;
};

const root = process.cwd();
const packagesRoot = path.join(root, "packages");
const workspacePackages = await readWorkspacePackages(packagesRoot);
const sourceFiles: {
  readonly filePath: string;
  readonly owner: WorkspacePackage;
}[] = [];

const packageFileGroups = await Promise.all(
  [...workspacePackages.values()].map(async (owner) => ({
    files: await collectSourceFiles(owner.root),
    owner,
  }))
);

for (const { files: packageFiles, owner } of packageFileGroups) {
  sourceFiles.push(...packageFiles.map((filePath) => ({ filePath, owner })));
}

sourceFiles.sort((first, second) =>
  first.filePath.localeCompare(second.filePath)
);

const diagnosticGroups = await Promise.all(
  sourceFiles.map(
    async ({ filePath, owner }) =>
      await inspectFile(root, packagesRoot, owner, workspacePackages, filePath)
  )
);
const diagnostics = diagnosticGroups.flat();

if (diagnostics.length === 0) {
  console.log(`boundary lint passed for ${String(sourceFiles.length)} files`);
} else {
  for (const diagnostic of diagnostics) {
    console.error(
      `${diagnostic.path}:${String(diagnostic.line)}:${String(diagnostic.column)} ${diagnostic.message}`
    );
  }

  process.exitCode = 1;
}
