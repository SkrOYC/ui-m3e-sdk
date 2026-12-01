import type { Dirent } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { emitIntakeArtifacts } from "./emit-values.ts";
import type { EmissionResult, IntakeArtifact } from "./emit-values.ts";
import { parseTokenFile } from "./kotlin-token-parser.ts";
import type { ParsedTokenFile } from "./kotlin-token-parser.ts";
import { fetchPinnedTokenSource } from "./pinned-source.ts";
import type { PinnedTokenSource } from "./pinned-source.ts";
import { readReferenceRegistries } from "./supplement.ts";
import { buildTokenCorpus } from "./token-corpus.ts";

export interface IntakeGeneration {
  readonly emission: EmissionResult;
  readonly source: PinnedTokenSource;
}

export interface CheckMismatch {
  readonly artifact: string;
  readonly message: string;
}

export interface IntakeCheckResult {
  readonly generation: IntakeGeneration;
  readonly mismatches: readonly CheckMismatch[];
}

const valuesDirectory = (referenceRoot: string): string =>
  path.join(referenceRoot, "values", "generated");

const parsePinnedFiles = (
  source: PinnedTokenSource
): readonly ParsedTokenFile[] => {
  const parsedFiles: ParsedTokenFile[] = [];
  const parseErrors: string[] = [];

  for (const file of source.files) {
    try {
      parsedFiles.push(parseTokenFile(file.content, file.path));
    } catch (error) {
      parseErrors.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (parseErrors.length > 0) {
    throw new Error(
      `pinned token parse failures (${String(parseErrors.length)}):\n${parseErrors.join("\n")}`
    );
  }

  return parsedFiles;
};

export const generateIntakeArtifacts = async (
  referenceRoot: string
): Promise<IntakeGeneration> => {
  const source = await fetchPinnedTokenSource();
  const parsedFiles = parsePinnedFiles(source);
  const corpus = buildTokenCorpus(parsedFiles);
  const registries = await readReferenceRegistries(referenceRoot);
  const emission = emitIntakeArtifacts(corpus, source, registries);

  return { emission, source };
};

export const writeIntakeArtifacts = async (
  referenceRoot: string,
  artifacts: readonly IntakeArtifact[]
): Promise<void> => {
  const outputDirectory = valuesDirectory(referenceRoot);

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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUnknownArray = (value: unknown): value is unknown[] =>
  Array.isArray(value);

const jsonDiffPaths = (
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

const tokenDiffMessages = (
  artifact: string,
  saved: unknown,
  generated: unknown
): string[] => {
  if (!isRecord(saved) || !isRecord(generated)) {
    return [
      `${artifact}: saved JSON and regenerated JSON have different shapes`,
    ];
  }

  if (!isUnknownArray(saved.tokens) || !isUnknownArray(generated.tokens)) {
    return [`${artifact}: token arrays have different shapes`];
  }

  const savedTokens = saved.tokens;
  const generatedTokens = generated.tokens;

  if (savedTokens.length !== generatedTokens.length) {
    return [
      `${artifact}: token count differs (saved ${String(savedTokens.length)}, regenerated ${String(generatedTokens.length)})`,
    ];
  }

  const messages: string[] = [];
  const count = Math.min(savedTokens.length, generatedTokens.length);

  for (let index = 0; index < count; index += 1) {
    const savedToken = savedTokens[index];
    const generatedToken = generatedTokens[index];

    if (JSON.stringify(savedToken) === JSON.stringify(generatedToken)) {
      continue;
    }

    const name =
      isRecord(savedToken) && typeof savedToken.name === "string"
        ? savedToken.name
        : `token at index ${String(index)}`;
    const customProperty =
      isRecord(savedToken) && typeof savedToken.customProperty === "string"
        ? ` (${savedToken.customProperty})`
        : "";
    const diffPaths = jsonDiffPaths(savedToken, generatedToken, "");
    const fields = diffPaths.length === 0 ? "" : ` at ${diffPaths.join(", ")}`;
    messages.push(
      `${artifact}: token ${name}${customProperty} differs${fields}`
    );
  }

  return messages;
};

const sourceChecksumMessages = (
  savedSourceBytes: Buffer,
  source: PinnedTokenSource
): string[] => {
  let saved: unknown;

  try {
    saved = JSON.parse(savedSourceBytes.toString("utf-8"));
  } catch {
    return ["sources.json: saved source manifest is not valid JSON"];
  }

  if (
    !isRecord(saved) ||
    !isRecord(saved.source) ||
    !Array.isArray(saved.files)
  ) {
    return ["sources.json: saved source manifest has an unexpected shape"];
  }

  const messages: string[] = [];
  const savedSource = saved.source;

  if (savedSource.commit !== source.commit) {
    messages.push(
      `sources.json: source commit differs (saved ${String(savedSource.commit)}, fetched ${source.commit})`
    );
  }

  if (savedSource.tree !== source.tree) {
    messages.push("sources.json: source tree checksum differs");
  }

  if (savedSource.aggregateSha256 !== source.aggregateSha256) {
    messages.push("sources.json: aggregate source checksum differs");
  }

  const savedFiles = new Map<string, Record<string, unknown>>();

  for (const file of saved.files) {
    if (isRecord(file) && typeof file.path === "string") {
      savedFiles.set(file.path, file);
    }
  }

  for (const file of source.files) {
    const savedFile = savedFiles.get(file.path);

    if (savedFile === undefined) {
      messages.push(`sources.json: missing saved checksum for ${file.path}`);
      continue;
    }

    if (savedFile.sha256 !== file.sha256) {
      messages.push(`sources.json: checksum mismatch for ${file.path}`);
    }

    if (savedFile.bytes !== file.bytes) {
      messages.push(`sources.json: byte count mismatch for ${file.path}`);
    }
  }

  return messages;
};

const structuralDiffMessages = (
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

const artifactDiffMessages = (
  artifact: IntakeArtifact,
  savedBytes: Buffer,
  source: PinnedTokenSource
): string[] => {
  const generatedBytes = Buffer.from(artifact.content, "utf-8");

  if (savedBytes.equals(generatedBytes)) {
    return [];
  }

  if (artifact.path === "sources.json") {
    const checksumMessages = sourceChecksumMessages(savedBytes, source);

    if (checksumMessages.length > 0) {
      return checksumMessages;
    }

    return structuralDiffMessages(artifact.path, savedBytes, artifact.content);
  }

  if (artifact.path.endsWith("tokens.json")) {
    try {
      const tokenMessages = tokenDiffMessages(
        artifact.path,
        JSON.parse(savedBytes.toString("utf-8")),
        JSON.parse(artifact.content)
      );

      if (tokenMessages.length > 0) {
        return tokenMessages;
      }
    } catch {
      return [
        `${artifact.path}: byte content differs and saved JSON cannot be parsed`,
      ];
    }
  }

  return structuralDiffMessages(artifact.path, savedBytes, artifact.content);
};

export const checkIntakeArtifacts = async (
  referenceRoot: string
): Promise<IntakeCheckResult> => {
  const generation = await generateIntakeArtifacts(referenceRoot);
  const outputDirectory = valuesDirectory(referenceRoot);
  const mismatches: CheckMismatch[] = [];
  const artifactNames = new Set(
    generation.emission.artifacts.map((artifact) => artifact.path)
  );
  let entries: Dirent[];

  try {
    entries = await readdir(outputDirectory, { withFileTypes: true });
  } catch {
    entries = [];
  }

  for (const entry of entries) {
    if (!entry.isFile() || !artifactNames.has(entry.name)) {
      mismatches.push({
        artifact: entry.name,
        message: `reference/values contains unexpected entry ${entry.name}`,
      });
    }
  }

  const savedArtifacts = await Promise.all(
    generation.emission.artifacts.map(async (artifact) => {
      try {
        return {
          artifact,
          bytes: await readFile(path.join(outputDirectory, artifact.path)),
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

    for (const message of artifactDiffMessages(
      artifact,
      bytes,
      generation.source
    )) {
      mismatches.push({ artifact: artifact.path, message });
    }
  }

  return { generation, mismatches };
};
