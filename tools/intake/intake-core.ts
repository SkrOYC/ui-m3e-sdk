import path from "node:path";

import {
  compareArtifactDirectory,
  isRecord,
  isUnknownArray,
  jsonDiffPaths,
  structuralJsonDiffMessages,
  writeArtifactDirectory,
} from "./artifact-diff.ts";
import type { CheckMismatch, IntakeArtifact } from "./artifact-diff.ts";
import { emitIntakeArtifacts } from "./emit-values.ts";
import type { EmissionResult } from "./emit-values.ts";
import { parseTokenFile } from "./kotlin-token-parser.ts";
import type { ParsedTokenFile } from "./kotlin-token-parser.ts";
import { fetchPinnedTokenSource } from "./pinned-source.ts";
import type { PinnedTokenSource } from "./pinned-source.ts";
import {
  checkShapeVectorArtifacts,
  generateShapeVectorArtifacts,
  writeShapeVectorArtifacts,
} from "./shape-vectors.ts";
import type {
  ShapeVectorCheckResult,
  ShapeVectorGeneration,
} from "./shape-vectors.ts";
import { readReferenceRegistries } from "./supplement.ts";
import { buildTokenCorpus } from "./token-corpus.ts";

export type { CheckMismatch, IntakeArtifact } from "./artifact-diff.ts";

export interface IntakeGeneration {
  readonly emission: EmissionResult;
  readonly source: PinnedTokenSource;
}

export interface IntakeCheckResult {
  readonly generation: IntakeGeneration;
  readonly mismatches: readonly CheckMismatch[];
}

export interface CompleteIntakeGeneration {
  readonly shapes: ShapeVectorGeneration;
  readonly values: IntakeGeneration;
}

export interface CompleteIntakeCheckResult {
  readonly generation: CompleteIntakeGeneration;
  readonly shapeResult: ShapeVectorCheckResult;
  readonly valueResult: IntakeCheckResult;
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
  await writeArtifactDirectory(valuesDirectory(referenceRoot), artifacts);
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

    return structuralJsonDiffMessages(
      artifact.path,
      savedBytes,
      artifact.content
    );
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

  return structuralJsonDiffMessages(
    artifact.path,
    savedBytes,
    artifact.content
  );
};

export const checkIntakeArtifacts = async (
  referenceRoot: string
): Promise<IntakeCheckResult> => {
  const generation = await generateIntakeArtifacts(referenceRoot);
  const mismatches = await compareArtifactDirectory({
    artifacts: generation.emission.artifacts,
    diagnostic: (artifact, savedBytes) =>
      artifactDiffMessages(artifact, savedBytes, generation.source),
    outputDirectory: valuesDirectory(referenceRoot),
    unexpectedEntryLabel: "reference/values",
  });

  return { generation, mismatches };
};

export const generateCompleteIntakeArtifacts = async (
  referenceRoot: string
): Promise<CompleteIntakeGeneration> => {
  const values = await generateIntakeArtifacts(referenceRoot);
  const shapes = await generateShapeVectorArtifacts();

  return { shapes, values };
};

export const writeCompleteIntakeArtifacts = async (
  referenceRoot: string,
  generation: CompleteIntakeGeneration
): Promise<void> => {
  await writeIntakeArtifacts(
    referenceRoot,
    generation.values.emission.artifacts
  );
  await writeShapeVectorArtifacts(referenceRoot, generation.shapes.artifacts);
};

export const checkCompleteIntakeArtifacts = async (
  referenceRoot: string
): Promise<CompleteIntakeCheckResult> => {
  const valueResult = await checkIntakeArtifacts(referenceRoot);
  const shapeResult = await checkShapeVectorArtifacts(referenceRoot);

  return {
    generation: {
      shapes: shapeResult.generation,
      values: valueResult.generation,
    },
    shapeResult,
    valueResult,
  };
};
