import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

import * as exportedDescriptions from "../../packages/core/dist/descriptions/index.js";
import { pinnedAndroidxCommit } from "../intake/pinned-source.ts";

const root = path.resolve(import.meta.dirname, "../..");
const changesetDirectory = path.join(root, ".changeset");
const evidenceDirectory = path.join(import.meta.dirname, "promotions");

const semver =
  /^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?<prerelease>-[\w.-]+)?(?:\+[\w.-]+)?$/u;
const adaptationNote = /^[ \t]*Adaptation:[ \t]+\S/mu;
const appliedAdaptationNote =
  /^[ \t]*(?:- (?:[0-9a-f]{7}: )?)?Adaptation:[ \t]+\S/mu;
const passingRunUrl =
  /^https:\/\/github\.com\/SkrOYC\/ui-m3e-sdk\/actions\/runs\/[1-9]\d*\/?$/u;
const reviewFile = /^reference\/reviews\/(?:[\w-]+\/)*[\w-]+\.(?:md|json)$/u;
const isoDate = /^\d{4}-\d{2}-\d{2}$/u;
const versionHeading = /^## /mu;
const foundationPackages = ["core", "react", "svelte", "web"] as const;
const foundationInstalls = [
  { directory: "packages/core", packages: ["core"] },
  { directory: "packages/react", packages: ["core", "react"] },
  { directory: "packages/svelte", packages: ["core", "svelte"] },
  { directory: "packages/web", packages: ["core", "web"] },
  { directory: "conformance", packages: foundationPackages },
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isDate = (value: unknown): value is string =>
  typeof value === "string" &&
  isoDate.test(value) &&
  Number.isFinite(Date.parse(value));

const readJson = async (file: string): Promise<unknown> =>
  JSON.parse(await readFile(file, "utf-8"));

const readOptionalText = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, "utf-8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
};

const pnpm = (...args: string[]): string =>
  execFileSync("pnpm", args, { cwd: root, encoding: "utf-8" });

interface VerifiedPins {
  foundation: string;
  materialCommit: string;
  materialDate: string;
}

const checkFoundationInstalls = async (version: string): Promise<void> => {
  await Promise.all(
    foundationInstalls.flatMap(({ directory, packages }) =>
      packages.map(async (name) => {
        const foundation = await readJson(
          path.join(
            root,
            directory,
            `node_modules/@ui-sdk/${name}/package.json`
          )
        );
        if (!isRecord(foundation) || foundation.version !== version) {
          throw new Error(
            `CAP-053: installed @ui-sdk/${name} in ${directory} must match verified-pins.json.`
          );
        }
      })
    )
  );
};

const checkPins = async (): Promise<VerifiedPins> => {
  const pins = await readJson(
    path.join(import.meta.dirname, "verified-pins.json")
  );
  const catalog: unknown = JSON.parse(
    pnpm("config", "get", "catalog", "--json")
  );
  if (
    !isRecord(pins) ||
    !isRecord(pins.foundation) ||
    typeof pins.foundation.version !== "string" ||
    !semver.test(pins.foundation.version) ||
    !isRecord(catalog)
  ) {
    throw new Error("CAP-053: invalid Foundation Library pin or catalog.");
  }
  const foundationVersion = pins.foundation.version;
  if (
    foundationPackages.some(
      (name) => catalog[`@ui-sdk/${name}`] !== foundationVersion
    )
  ) {
    throw new Error(
      "CAP-053: unverified Foundation Library pin. All Foundation catalog entries must match verified-pins.json."
    );
  }

  await checkFoundationInstalls(foundationVersion);

  const manifest = await readJson(
    path.join(root, "reference/values/generated/sources.json")
  );
  const material = pins.materialReference;
  if (
    !isRecord(material) ||
    !isDate(material.date) ||
    !isRecord(manifest) ||
    !isRecord(manifest.source) ||
    material.commit !== pinnedAndroidxCommit ||
    material.commit !== manifest.source.commit ||
    !hasText(material.aggregateSha256) ||
    material.aggregateSha256 !== manifest.source.aggregateSha256
  ) {
    throw new Error(
      "CAP-053: unverified Material Reference pin. The intake pin and generated source manifest must match verified-pins.json."
    );
  }
  if (
    typeof pins.passingRun !== "string" ||
    !passingRunUrl.test(pins.passingRun)
  ) {
    throw new Error("CAP-053: the verified pins require a passing CI run URL.");
  }
  return {
    foundation: pins.foundation.version,
    materialCommit: material.commit,
    materialDate: material.date,
  };
};

interface WorkspacePackage {
  name: string;
  path: string;
  version: string;
}

const isWorkspacePackage = (value: unknown): value is WorkspacePackage =>
  isRecord(value) &&
  typeof value.name === "string" &&
  typeof value.path === "string" &&
  typeof value.version === "string" &&
  semver.test(value.version);

const checkLockstep = (): WorkspacePackage[] => {
  const listed: unknown = JSON.parse(
    pnpm("list", "-r", "--depth", "-1", "--json")
  );
  if (!Array.isArray(listed)) {
    throw new TypeError("ADR-0009: could not read the workspace packages.");
  }
  const packages = listed.filter(
    (entry) =>
      isRecord(entry) &&
      entry.path !== root &&
      entry.name !== "@ui-m3e-sdk/site"
  );
  if (packages.length === 0 || !packages.every(isWorkspacePackage)) {
    throw new Error(
      "ADR-0009: the versioned workspace packages require valid versions."
    );
  }
  if (new Set(packages.map(({ version }) => version)).size !== 1) {
    throw new Error(
      "ADR-0009: all versioned workspace packages must share one version."
    );
  }
  return packages;
};

const allowsMajor = (foundation: string): boolean => {
  const { major, minor, patch, prerelease } =
    semver.exec(foundation)?.groups ?? {};
  return (
    Number(major) > 0 &&
    (major !== "1" ||
      minor !== "0" ||
      patch !== "0" ||
      prerelease === undefined)
  );
};

const checkAppliedVersion = async (
  packages: WorkspacePackage[],
  foundation: string
): Promise<void> => {
  const version = packages[0]?.version;
  const { major, minor, patch, prerelease } =
    semver.exec(version ?? "")?.groups ?? {};
  if (Number(major) > 0 && !allowsMajor(foundation)) {
    throw new Error(
      "ADR-0009: a major version requires Foundation Library 1.0.0 or later."
    );
  }
  if (Number(minor) === 0 || patch !== "0" || prerelease !== undefined) {
    return;
  }

  const notes = await Promise.all(
    packages.map(async (pkg) => {
      const changelog = await readOptionalText(
        path.join(pkg.path, "CHANGELOG.md")
      );
      return changelog?.split(versionHeading).some((section) => {
        const newline = section.indexOf("\n");
        return (
          section.slice(0, newline).trim() === version &&
          appliedAdaptationNote.test(section)
        );
      });
    })
  );
  if (!notes.some(Boolean)) {
    throw new Error(
      `CAP-058: minor version ${version} requires an adaptation note in its changelog.`
    );
  }
};

const isChangeset = (name: string): boolean =>
  name.endsWith(".md") &&
  !name.startsWith(".") &&
  !["readme.md", "agents.md", "claude.md", "gemini.md"].includes(
    name.toLowerCase()
  );

const hasPendingChangesets = async (): Promise<boolean> => {
  const entries = await readdir(changesetDirectory);
  if (entries.includes("pre.json") || entries.some(isChangeset)) {
    return true;
  }
  if (entries.includes("pre")) {
    const preEntries = await readdir(path.join(changesetDirectory, "pre"));
    return preEntries.some(isChangeset);
  }
  return false;
};

interface ProposedRelease {
  name: string;
  type: string;
  newVersion: string;
}

const isProposedRelease = (value: unknown): value is ProposedRelease =>
  isRecord(value) &&
  typeof value.name === "string" &&
  typeof value.type === "string" &&
  typeof value.newVersion === "string";

const checkReleasePlan = async (
  packages: WorkspacePackage[],
  foundation: string
): Promise<void> => {
  if (!(await hasPendingChangesets())) {
    return;
  }
  const scratch = await mkdtemp(path.join(tmpdir(), "ui-m3e-release-"));
  try {
    const output = path.join(scratch, "plan.json");
    pnpm("exec", "changeset", "status", "--output", output);
    const plan = await readJson(output);
    if (
      !isRecord(plan) ||
      !Array.isArray(plan.releases) ||
      !Array.isArray(plan.changesets)
    ) {
      throw new Error("ADR-0009: could not read the Changesets release plan.");
    }
    const releases = plan.releases.filter(
      (release) => !(isRecord(release) && release.type === "none")
    );
    if (!releases.every(isProposedRelease)) {
      throw new Error(
        "ADR-0009: could not read the proposed package versions."
      );
    }
    if (
      releases.some(({ type }) => type === "major") &&
      !allowsMajor(foundation)
    ) {
      throw new Error(
        "ADR-0009: a major bump requires Foundation Library 1.0.0 or later."
      );
    }
    if (
      releases.length > 0 &&
      (new Set(releases.map(({ newVersion }) => newVersion)).size !== 1 ||
        packages.some(
          ({ name }) => !releases.some((release) => release.name === name)
        ))
    ) {
      throw new Error(
        "ADR-0009: the Changesets plan must bump all versioned packages in lockstep."
      );
    }
    for (const changeset of plan.changesets) {
      if (!isRecord(changeset) || !Array.isArray(changeset.releases)) {
        throw new Error("ADR-0009: could not read a Changesets entry.");
      }
      const isMinor = changeset.releases.some(
        (release) => isRecord(release) && release.type === "minor"
      );
      if (
        isMinor &&
        (typeof changeset.summary !== "string" ||
          !adaptationNote.test(changeset.summary))
      ) {
        throw new Error(
          `CAP-058: changeset ${String(changeset.id)} requires an adaptation note for a minor bump.`
        );
      }
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
};

const checkReviewFile = async (review: string): Promise<void> => {
  try {
    const entry = await stat(path.join(root, review));
    if (entry.isFile()) {
      return;
    }
  } catch (error) {
    if (!(
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    )) {
      throw error;
    }
  }
  throw new Error(`NFC-01: missing family coverage review ${review}.`);
};

const checkOwnerReview = (name: string, ownerReview: unknown): void => {
  if (
    !isRecord(ownerReview) ||
    !hasText(ownerReview.approvedBy) ||
    !isDate(ownerReview.date) ||
    ownerReview.appearance !== "approved" ||
    ownerReview.motion !== "approved" ||
    ownerReview.keyboard !== "passed" ||
    ownerReview.screenReader !== "passed"
  ) {
    throw new Error(
      `NFC-01: ${name} requires owner approval of appearance and motion, and keyboard and screen reader review.`
    );
  }
};

const checkPromotion = async (
  name: string,
  pins: VerifiedPins
): Promise<void> => {
  const text = await readOptionalText(
    path.join(evidenceDirectory, `${name}.json`)
  );
  const evidence: unknown = text === undefined ? undefined : JSON.parse(text);
  if (
    !isRecord(evidence) ||
    evidence.coverage !== "complete" ||
    !Array.isArray(evidence.gaps) ||
    evidence.gaps.length !== 0 ||
    typeof evidence.review !== "string" ||
    !reviewFile.test(evidence.review)
  ) {
    throw new Error(
      `NFC-01: ${name} requires a full applicable coverage review with no open gaps.`
    );
  }
  await checkReviewFile(evidence.review);

  if (
    evidence.foundation !== pins.foundation ||
    evidence.materialCommit !== pins.materialCommit ||
    evidence.materialDate !== pins.materialDate
  ) {
    throw new Error(
      `NFC-01: ${name} requires approval for the currently verified pins.`
    );
  }
  const { gates, ownerReview } = evidence;
  if (
    !isRecord(gates) ||
    typeof gates.passingRun !== "string" ||
    !passingRunUrl.test(gates.passingRun) ||
    gates.react !== "passed" ||
    gates.svelte !== "passed" ||
    gates.web !== "passed"
  ) {
    throw new Error(
      `CAP-052: ${name} requires passing Release Gates in React, Svelte, and Web.`
    );
  }
  checkOwnerReview(name, ownerReview);
};

try {
  const pins = await checkPins();
  const packages = checkLockstep();
  await checkAppliedVersion(packages, pins.foundation);
  await checkReleasePlan(packages, pins.foundation);
  const promotions: Promise<void>[] = [];
  for (const value of Object.values(exportedDescriptions)) {
    if (
      typeof value === "object" &&
      "cases" in value &&
      value.status === "released"
    ) {
      promotions.push(checkPromotion(value.name, pins));
    }
  }
  await Promise.all(promotions);
  console.log("Release rules passed.");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
