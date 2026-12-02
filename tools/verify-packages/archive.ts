import assert from "node:assert/strict";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import nodePath from "node:path";

import {
  families,
  object,
  packageNames,
  parseObject,
  readText,
  run,
  scope,
} from "./shared.ts";

type PackageName = (typeof packageNames)[number];

interface Archive {
  readonly name: string;
  readonly path: string;
  readonly files: ReadonlySet<string>;
  readonly manifest: Record<string, unknown>;
}

export interface PackedSet {
  readonly tarballs: Record<string, string>;
  readonly peers: Record<string, string>;
}

const workspaceSpecifier = /"(?:workspace|catalog):/u;
const componentLink = /\]\((?<page>components\/[^)]+)\)/gu;
const sveltePackageRoot = "/node_modules/@ui-m3e-sdk/svelte/";

const archiveFile = (path: string, file: string, repo: string): string =>
  run("tar", ["-xOzf", path, `package/${file}`], repo, {
    capture: true,
  });

const readArchive = (path: string, repo: string): Archive => {
  const contents = run("tar", ["-tzf", path], repo, { capture: true })
    .trim()
    .split("\n");
  const files = new Set(
    contents
      .filter((entry) => !entry.endsWith("/"))
      .map((entry) => {
        assert.ok(
          entry.startsWith("package/") && !entry.split("/").includes(".."),
          `${path}: invalid archive entry ${entry}`
        );
        return entry.slice("package/".length);
      })
  );
  assert.equal(
    files.size,
    contents.filter((entry) => !entry.endsWith("/")).length,
    `${path}: duplicate archive entries`
  );
  const text = archiveFile(path, "package.json", repo);
  assert.ok(
    !workspaceSpecifier.test(text),
    `${path} contains an unrewritten workspace or catalog reference:\n${text}`
  );
  const manifest = parseObject(text);
  const { name } = manifest;
  assert.ok(typeof name === "string", `${path}: missing package name`);
  return { files, manifest, name, path };
};

const verifyDocs = (archive: Archive, repo: string): void => {
  const { files, name, path } = archive;
  const pages = families.map((family) => `components/${family}.md`);
  assert.deepEqual(
    [...files].filter((file) => file.startsWith("docs/")).toSorted(),
    ["docs/llms.txt", ...pages.map((page) => `docs/${page}`)].toSorted(),
    `${name}: unexpected packed documentation`
  );
  const index = archiveFile(path, "docs/llms.txt", repo);
  assert.ok(
    index.startsWith(`# ${name}\n`),
    `${name}: incorrect package documentation index`
  );
  const links = [...index.matchAll(componentLink)].map(
    ({ groups }) => groups?.page
  );
  assert.equal(
    links.length,
    pages.length,
    `${name}: incorrect component link count in docs/llms.txt`
  );
  assert.deepEqual(
    new Set(links),
    new Set(pages),
    `${name}: incorrect component links in docs/llms.txt`
  );
  for (const page of pages) {
    assert.ok(
      archiveFile(path, `docs/${page}`, repo).trim().length > 0,
      `${name}: empty docs/${page}`
    );
  }
};

const verifyLegal = (archive: Archive, repo: string): void => {
  const { manifest, name, path } = archive;
  assert.equal(
    manifest.license,
    "Apache-2.0",
    `${name}: incorrect license metadata`
  );
  assert.equal(
    archiveFile(path, "LICENSE", repo),
    readText(nodePath.join(repo, "LICENSE")),
    `${name}: incorrect LICENSE`
  );
  if (name === `${scope}/core`) {
    assert.equal(
      archiveFile(path, "NOTICE", repo),
      readText(nodePath.join(repo, "packages/core/NOTICE")),
      `${name}: incorrect NOTICE`
    );
  }
};

const verifyCss = (archive: Archive, name: PackageName, repo: string): void => {
  const css = name === "core" ? "./css/*" : "./css/buttons.css";
  const exports = object(archive.manifest.exports);
  assert.equal(exports[css], css, `${archive.name}: incorrect CSS export`);
  const entries =
    name === "core"
      ? [
          "css/base.css",
          "css/index.css",
          ...families.map((family) => `css/components/${family}.css`),
        ]
      : ["css/buttons.css"];
  for (const file of entries) {
    assert.ok(
      archive.files.has(file),
      `${archive.name}: missing export target ${file}`
    );
  }
  for (const file of archive.files) {
    if (file.startsWith("css/") && file.endsWith(".css")) {
      assert.ok(
        archiveFile(archive.path, file, repo).trim().length > 0,
        `${archive.name}: empty CSS asset ${file}`
      );
    }
  }
};

const verifySvelteTypes = (
  archive: Archive,
  repo: string,
  scratch: string
): void => {
  // ATTW's Node ESM resolver lacks the Svelte compiler's .svelte handling.
  // Its bundler resolution and all non-Svelte imports are still required.
  const report = run(
    "attw",
    [
      archive.path,
      "--profile",
      "esm-only",
      "--no-definitely-typed",
      "--format",
      "json",
      "--ignore-rules",
      "internal-resolution-error",
    ],
    scratch,
    { capture: true }
  );
  const analysis = object(parseObject(report).analysis);
  const resolutionProblems = analysis.problems;
  assert.ok(
    Array.isArray(resolutionProblems),
    "ATTW did not report Svelte resolution details"
  );
  for (const entry of resolutionProblems) {
    const { kind, fileName, moduleSpecifier, resolutionOption } = object(entry);
    if (kind !== "InternalResolutionError") {
      continue;
    }
    assert.ok(
      resolutionOption === "node16" &&
        typeof fileName === "string" &&
        fileName.startsWith(sveltePackageRoot) &&
        typeof moduleSpecifier === "string" &&
        moduleSpecifier.startsWith(".") &&
        moduleSpecifier.endsWith(".svelte"),
      `${archive.name}: unexpected declaration resolution error:\n${JSON.stringify(entry, null, 2)}`
    );
    const component = nodePath.posix.join(
      nodePath.posix.dirname(fileName.slice(sveltePackageRoot.length)),
      moduleSpecifier
    );
    for (const file of [component, `${component}.d.ts`]) {
      assert.ok(
        archive.files.has(file) && archiveFile(archive.path, file, repo).trim(),
        `${archive.name}: missing component source or declarations at ${file}`
      );
    }
  }
  process.stdout.write(
    `${archive.name}: ATTW passed with .svelte declarations verified separately for Node ESM\n`
  );
};

const verifyTools = (
  archive: Archive,
  name: PackageName,
  repo: string,
  scratch: string
): void => {
  run("publint", ["run", archive.path, "--strict"], scratch);
  if (name === "svelte") {
    verifySvelteTypes(archive, repo, scratch);
    return;
  }
  const args = [
    archive.path,
    "--profile",
    "esm-only",
    "--no-definitely-typed",
    "--quiet",
  ];
  // Stylesheets have no TypeScript entry point. Their export targets were checked in the archive.
  if (name === "core" || name === "web") {
    verifyCss(archive, name, repo);
    args.push(
      "--exclude-entrypoints",
      name === "core" ? "css/*" : "css/buttons.css"
    );
  }
  run("attw", args, scratch);
  process.stdout.write(`${archive.name}: ATTW passed\n`);
};

const collectPeers = (
  archive: Archive,
  name: PackageName,
  repo: string,
  peers: Record<string, string>
): void => {
  const core = `${scope}/core`;
  const declared = object(archive.manifest.peerDependencies);
  if (name !== "core") {
    assert.equal(
      declared[core],
      archive.manifest.version,
      `${archive.name}: core must be an exact-version peer`
    );
  }
  for (const field of ["dependencies", "optionalDependencies"]) {
    for (const dependency of Object.keys(
      object(archive.manifest[field] ?? {})
    )) {
      assert.ok(
        !dependency.startsWith("@ui-sdk/") &&
          ![core, "react", "react-dom", "svelte"].includes(dependency),
        `${archive.name}: ${dependency} must remain a peer`
      );
    }
  }
  for (const peer of Object.keys(declared)) {
    if (peer === core) {
      continue;
    }
    const { version } = parseObject(
      readText(
        nodePath.join(
          repo,
          "packages",
          name,
          "node_modules",
          peer,
          "package.json"
        )
      )
    );
    assert.ok(
      typeof version === "string",
      `${archive.name}: no installed version for peer ${peer}`
    );
    assert.equal(
      peers[peer] ?? version,
      version,
      `${archive.name}: inconsistent verified version for ${peer}`
    );
    peers[peer] = version;
  }
};

export const packAndVerify = (repo: string, scratch: string): PackedSet => {
  const destination = nodePath.join(scratch, "tarballs");
  mkdirSync(destination);
  const archives = new Map<string, Archive>();
  for (const name of packageNames) {
    run(
      "pnpm",
      [
        "--filter",
        `${scope}/${name}`,
        "pack",
        "--pack-destination",
        destination,
        "--json",
      ],
      repo,
      { capture: true }
    );
  }
  for (const file of readdirSync(destination)) {
    const path = nodePath.join(destination, file);
    assert.ok(
      file.endsWith(".tgz") && statSync(path).isFile(),
      `Unexpected pack output: ${path}`
    );
    const archive = readArchive(path, repo);
    assert.ok(
      !archives.has(archive.name),
      `Duplicate tarball for ${archive.name}`
    );
    archives.set(archive.name, archive);
  }
  assert.equal(
    archives.size,
    packageNames.length,
    "Unexpected number of packed packages"
  );
  const tarballs: Record<string, string> = {};
  const peers: Record<string, string> = {};
  const release = archives.get(`${scope}/core`)?.manifest.version;
  assert.ok(
    typeof release === "string",
    "Core archive is missing or has no version"
  );
  for (const name of packageNames) {
    const archive = archives.get(`${scope}/${name}`);
    assert.ok(archive, `Missing tarball for ${scope}/${name}`);
    assert.equal(
      archive.manifest.version,
      release,
      `${archive.name}: inconsistent release version`
    );
    verifyDocs(archive, repo);
    verifyLegal(archive, repo);
    collectPeers(archive, name, repo, peers);
    verifyTools(archive, name, repo, scratch);
    tarballs[archive.name] = archive.path;
  }
  process.stdout.write(
    `${archives.size} tarballs verified, each with an index, ${families.length} component pages and LICENSE. Core NOTICE verified.\n`
  );
  return { peers, tarballs };
};
