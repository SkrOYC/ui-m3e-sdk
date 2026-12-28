import { createHash } from "node:crypto";

import type { TaskFixture } from "./fixture.ts";

export interface ProseVariant {
  readonly documents: Readonly<Record<string, string>>;
  readonly name: string;
}

export interface BlindedArm {
  readonly armId: string;
  readonly prompt: string;
  readonly promptSha256: string;
}

export interface BlindKeyEntry {
  readonly armId: string;
  readonly variant: string;
}

export interface BlindKey {
  readonly entries: readonly BlindKeyEntry[];
  readonly fixtureId: string;
}

export interface BlindedPromptSet {
  readonly arms: readonly BlindedArm[];
  readonly blindKey: BlindKey;
  readonly fixtureId: string;
}

const sha256 = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

const validateVariants = (variants: readonly ProseVariant[]): void => {
  if (variants.length === 0) {
    throw new Error("At least one prose variant is required");
  }
  const names = new Set<string>();
  for (const variant of variants) {
    if (variant.name.trim().length === 0) {
      throw new Error("Prose variant names must be non-empty");
    }
    if (names.has(variant.name)) {
      throw new Error(`Duplicate prose variant name ${variant.name}`);
    }
    names.add(variant.name);
    if (
      typeof variant.documents !== "object" ||
      variant.documents === null ||
      Array.isArray(variant.documents)
    ) {
      throw new Error(
        `Prose variant ${variant.name} documents must be a record of paths to text`
      );
    }
    for (const [documentPath, content] of Object.entries(variant.documents)) {
      if (typeof content !== "string") {
        throw new TypeError(
          `Prose variant ${variant.name} document ${documentPath} must be a string`
        );
      }
    }
  }
};

const renderPrompt = (fixture: TaskFixture, variant: ProseVariant): string => {
  const documentSections = fixture.proseFiles.flatMap((documentPath) => {
    const content = variant.documents[documentPath];
    if (content === undefined || content.trim().length === 0) {
      return [];
    }
    return [`### ${documentPath}\n\n${content.trim()}`];
  });
  const sections = [
    `# Task: ${fixture.title}`,
    fixture.prompt.trim(),
    `## Acceptance criteria\n\n${fixture.acceptanceCriteria
      .map((criterion) => `- ${criterion.trim()}`)
      .join("\n")}`,
  ];
  if (documentSections.length > 0) {
    sections.push(
      `## Repository instructions\n\n${documentSections.join("\n\n")}`
    );
  }
  return `${sections.join("\n\n")}\n`;
};

const armIdFor = (fixture: TaskFixture, variant: ProseVariant): string => {
  const hash = createHash("sha256");
  hash.update(fixture.id);
  hash.update("\0");
  hash.update(variant.name);
  for (const documentPath of fixture.proseFiles.toSorted()) {
    hash.update("\0");
    hash.update(documentPath);
    hash.update("\0");
    hash.update(variant.documents[documentPath] ?? "");
  }
  return `arm-${hash.digest("hex").slice(0, 16)}`;
};

export const assembleBlindedPrompts = (
  fixture: TaskFixture,
  variants: readonly ProseVariant[]
): BlindedPromptSet => {
  validateVariants(variants);
  const scored = variants
    .map((variant) => {
      const prompt = renderPrompt(fixture, variant);
      return {
        armId: armIdFor(fixture, variant),
        prompt,
        promptSha256: sha256(prompt),
        variant: variant.name,
      };
    })
    .toSorted(
      (first, second) =>
        first.armId.localeCompare(second.armId) ||
        first.variant.localeCompare(second.variant)
    );
  return {
    arms: scored.map(({ armId, prompt, promptSha256 }) => ({
      armId,
      prompt,
      promptSha256,
    })),
    blindKey: {
      entries: scored.map(({ armId, variant }) => ({ armId, variant })),
      fixtureId: fixture.id,
    },
    fixtureId: fixture.id,
  };
};

export const variantForArm = (blindKey: BlindKey, armId: string): string => {
  const entry = blindKey.entries.find((candidate) => candidate.armId === armId);
  if (entry === undefined) {
    throw new Error(`Unknown arm ${armId} for fixture ${blindKey.fixtureId}`);
  }
  return entry.variant;
};
