import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface TaskFixture {
  readonly acceptanceCriteria: readonly string[];
  readonly category: string;
  readonly id: string;
  readonly prompt: string;
  readonly proseFiles: readonly string[];
  readonly provenance: string;
  readonly title: string;
}

const fixtureFields = new Set([
  "acceptanceCriteria",
  "category",
  "id",
  "prompt",
  "proseFiles",
  "provenance",
  "title",
]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const guidelinesPath = ".constitution/tech-spec/guidelines.md";
const instructionsPath = "CLAUDE.md";
const skillsPrefix = "skills/";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const fail = (source: string, message: string): never => {
  throw new Error(`Invalid task fixture ${source}: ${message}`);
};

const requireText = (
  record: Record<string, unknown>,
  field: string,
  source: string
): string => {
  const value = record[field];
  if (typeof value !== "string" || value.trim().length === 0) {
    return fail(source, `${field} must be a non-empty string`);
  }
  return value;
};

const requireSlug = (
  record: Record<string, unknown>,
  field: string,
  source: string
): string => {
  const value = requireText(record, field, source);
  if (!slugPattern.test(value)) {
    return fail(source, `${field} must be a lowercase kebab-case slug`);
  }
  return value;
};

const isProseDocument = (value: string): boolean =>
  value === instructionsPath ||
  value === guidelinesPath ||
  value.startsWith(skillsPrefix);

const requireProsePath = (value: string, source: string): string => {
  if (
    value.trim() !== value ||
    value.length === 0 ||
    value.includes("\\") ||
    value.startsWith("/") ||
    value === "." ||
    value === ".." ||
    value.startsWith("../") ||
    path.posix.normalize(value) !== value
  ) {
    return fail(source, `proseFiles contains an unsafe path: ${value}`);
  }
  if (!isProseDocument(value)) {
    return fail(
      source,
      `proseFiles path is outside CLAUDE.md, ${guidelinesPath}, and skills/: ${value}`
    );
  }
  return value;
};

const requireUnique = (
  values: readonly string[],
  field: string,
  source: string
): readonly string[] => {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      return fail(source, `${field} contains duplicate value ${value}`);
    }
    seen.add(value);
  }
  return values;
};

const requireStringList = (
  record: Record<string, unknown>,
  field: string,
  source: string
): readonly string[] => {
  const value = record[field];
  if (!Array.isArray(value) || value.length === 0) {
    return fail(source, `${field} must be a non-empty array`);
  }
  const strings = value.map((entry) => {
    if (typeof entry !== "string" || entry.trim().length === 0) {
      return fail(source, `${field} entries must be non-empty strings`);
    }
    return entry;
  });
  return requireUnique(strings, field, source);
};

export const parseTaskFixture = (
  raw: unknown,
  source = "<memory>"
): TaskFixture => {
  if (!isRecord(raw)) {
    return fail(source, "expected a JSON object");
  }
  for (const key of Object.keys(raw)) {
    if (!fixtureFields.has(key)) {
      return fail(source, `unknown field ${key}`);
    }
  }
  const id = requireSlug(raw, "id", source);
  const category = requireSlug(raw, "category", source);
  const title = requireText(raw, "title", source);
  const provenance = requireText(raw, "provenance", source);
  const prompt = requireText(raw, "prompt", source);
  const proseFiles = requireStringList(raw, "proseFiles", source).map((entry) =>
    requireProsePath(entry, source)
  );
  const acceptanceCriteria = requireStringList(
    raw,
    "acceptanceCriteria",
    source
  );
  return {
    acceptanceCriteria,
    category,
    id,
    prompt,
    proseFiles,
    provenance,
    title,
  };
};

export const loadTaskFixtures = async (
  directory: string
): Promise<readonly TaskFixture[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const fixtureFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .toSorted((first, second) => first.localeCompare(second));
  if (fixtureFiles.length === 0) {
    throw new Error(`No task fixture JSON files found in ${directory}`);
  }
  const fixtures = await Promise.all(
    fixtureFiles.map(async (fileName) => {
      const filePath = path.join(directory, fileName);
      let parsed: unknown;
      try {
        parsed = JSON.parse(await readFile(filePath, "utf-8"));
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(
          `Could not parse task fixture ${filePath}: ${message}`,
          { cause: error }
        );
      }
      const fixture = parseTaskFixture(parsed, filePath);
      const expectedName = `${fixture.id}.json`;
      if (fileName !== expectedName) {
        throw new Error(
          `Task fixture ${filePath} has id ${fixture.id}; expected file name ${expectedName}`
        );
      }
      return fixture;
    })
  );
  const ids = new Set<string>();
  for (const fixture of fixtures) {
    if (ids.has(fixture.id)) {
      throw new Error(
        `Duplicate task fixture id ${fixture.id} in ${directory}`
      );
    }
    ids.add(fixture.id);
  }
  return fixtures;
};
