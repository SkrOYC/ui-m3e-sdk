import type { Dirent } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export interface IntakeArtifact {
  readonly content: string;
  readonly path: string;
}

export interface CheckMismatch {
  readonly artifact: string;
  readonly message: string;
}

export interface ArtifactDirectoryComparison {
  readonly artifacts: readonly IntakeArtifact[];
  readonly diagnostic?: (
    artifact: IntakeArtifact,
    savedBytes: Buffer,
    generatedBytes: Buffer
  ) => readonly string[];
  readonly outputDirectory: string;
  readonly unexpectedEntryLabel: string;
}

export const writeArtifactDirectory = async (
  outputDirectory: string,
  artifacts: readonly IntakeArtifact[]
): Promise<void> => {
  for (const artifact of artifacts) {
    if (
      artifact.path.length === 0 ||
      artifact.path.includes("/") ||
      artifact.path.includes("\\") ||
      artifact.path === "." ||
      artifact.path === ".."
    ) {
      throw new Error(`unsafe artifact path ${artifact.path}`);
    }
  }

  await rm(outputDirectory, { force: true, recursive: true });
  await mkdir(outputDirectory, { recursive: true });

  await Promise.all(
    artifacts.map(async (artifact) => {
      await writeFile(
        path.join(outputDirectory, artifact.path),
        artifact.content,
        "utf-8"
      );
    })
  );
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isUnknownArray = (value: unknown): value is unknown[] =>
  Array.isArray(value);

export const jsonDiffPaths = (
  saved: unknown,
  generated: unknown,
  currentPath: string
): string[] => {
  if (Object.is(saved, generated)) {
    return [];
  }

  if (isUnknownArray(saved) && isUnknownArray(generated)) {
    if (saved.length !== generated.length) {
      return [`${currentPath}.length`];
    }

    for (let index = 0; index < saved.length; index += 1) {
      const nested = jsonDiffPaths(
        saved[index],
        generated[index],
        `${currentPath}[${String(index)}]`
      );

      if (nested.length > 0) {
        return nested;
      }
    }

    return [];
  }

  if (isRecord(saved) && isRecord(generated)) {
    const keys = [
      ...new Set([...Object.keys(saved), ...Object.keys(generated)]),
    ].toSorted((first, second) => first.localeCompare(second));

    for (const key of keys) {
      const nested = jsonDiffPaths(
        saved[key],
        generated[key],
        currentPath === "" ? key : `${currentPath}.${key}`
      );

      if (nested.length > 0) {
        return nested;
      }
    }

    return [];
  }

  return [currentPath === "" ? "$" : currentPath];
};

export const structuralJsonDiffMessages = (
  artifactPath: string,
  savedBytes: Buffer,
  generatedContent: string
): string[] => {
  let saved: unknown;
  let generated: unknown;

  try {
    saved = JSON.parse(savedBytes.toString("utf-8"));
    generated = JSON.parse(generatedContent);
  } catch {
    return [
      `${artifactPath}: byte content differs and saved JSON cannot be parsed`,
    ];
  }

  const diffPaths = jsonDiffPaths(saved, generated, "");

  if (diffPaths.length === 0) {
    return [
      `${artifactPath}: byte content differs but both parse to identical JSON (whitespace or formatting difference)`,
    ];
  }

  return [`${artifactPath}: JSON content differs at ${diffPaths.join(", ")}`];
};

export const compareArtifactDirectory = async (
  comparison: ArtifactDirectoryComparison
): Promise<readonly CheckMismatch[]> => {
  const mismatches: CheckMismatch[] = [];
  const artifactNames = new Set(
    comparison.artifacts.map((artifact) => artifact.path)
  );
  let entries: Dirent[];

  try {
    entries = await readdir(comparison.outputDirectory, {
      withFileTypes: true,
    });
  } catch {
    entries = [];
  }

  for (const entry of entries) {
    if (!entry.isFile() || !artifactNames.has(entry.name)) {
      mismatches.push({
        artifact: entry.name,
        message: `${comparison.unexpectedEntryLabel} contains unexpected entry ${entry.name}`,
      });
    }
  }

  const savedArtifacts = await Promise.all(
    comparison.artifacts.map(async (artifact) => {
      try {
        return {
          artifact,
          bytes: await readFile(
            path.join(comparison.outputDirectory, artifact.path)
          ),
        };
      } catch {
        return { artifact, bytes: null };
      }
    })
  );

  for (const { artifact, bytes } of savedArtifacts) {
    if (bytes === null) {
      mismatches.push({
        artifact: artifact.path,
        message: `${artifact.path}: saved artifact is missing`,
      });
      continue;
    }

    const generatedBytes = Buffer.from(artifact.content, "utf-8");

    if (bytes.equals(generatedBytes)) {
      continue;
    }

    const diagnosticMessages =
      comparison.diagnostic?.(artifact, bytes, generatedBytes) ?? [];
    const messages =
      diagnosticMessages.length > 0
        ? diagnosticMessages
        : structuralJsonDiffMessages(artifact.path, bytes, artifact.content);

    for (const message of messages) {
      mismatches.push({ artifact: artifact.path, message });
    }
  }

  return mismatches;
};
