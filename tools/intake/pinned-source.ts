import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import type { Readable } from "node:stream";
import { text } from "node:stream/consumers";

export const pinnedAndroidxCommit = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";
export const pinnedTokenDirectory =
  "compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens";

const androidxRepository = "https://github.com/androidx/androidx.git";
const expectedTokenFileCount = 120;

export interface PinnedSourceFile {
  readonly bytes: number;
  readonly content: string;
  readonly path: string;
  readonly sha256: string;
}

export interface PinnedTokenSource {
  readonly aggregateSha256: string;
  readonly commit: string;
  readonly directory: string;
  readonly files: readonly PinnedSourceFile[];
  readonly repository: string;
  readonly tree: string;
}

const sha256 = (value: string | Buffer): string =>
  createHash("sha256").update(value).digest("hex");

const requireReadable = (stream: Readable | null, label: string): Readable => {
  if (stream === null) {
    throw new Error(`git ${label} stream is unavailable`);
  }

  return stream;
};

const utf8Stream = async (stream: Readable): Promise<string> =>
  await text(stream);

const runGit = async (arguments_: readonly string[]): Promise<string> => {
  const child = spawn("git", arguments_, {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stdout = utf8Stream(requireReadable(child.stdout, "stdout"));
  const stderr = utf8Stream(requireReadable(child.stderr, "stderr"));
  const closeValues = once(child, "close").then(
    (values) => values as unknown[]
  );
  const errorValues = once(child, "error").then(
    (values) => values as unknown[]
  );
  const outcome = await Promise.race([
    closeValues.then((values) => ({ kind: "close" as const, values })),
    errorValues.then((values) => ({ kind: "error" as const, values })),
  ]);
  const [stdoutText, stderrText] = await Promise.all([stdout, stderr]);

  if (outcome.kind === "error") {
    const [error] = outcome.values;
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`git ${arguments_.join(" ")} failed: ${message}`);
  }

  const [exitCode] = outcome.values;

  if (exitCode !== 0) {
    const detail = stderrText.trim();
    throw new Error(
      `git ${arguments_.join(" ")} failed: ${detail || `exit code ${String(exitCode)}`}`
    );
  }

  return stdoutText.trim();
};

export const aggregateSourceChecksum = (
  files: readonly PinnedSourceFile[]
): string => {
  const hash = createHash("sha256");

  for (const file of [...files].toSorted((first, second) =>
    first.path.localeCompare(second.path)
  )) {
    hash.update(file.path);
    hash.update("\0");
    hash.update(file.sha256);
    hash.update("\0");
    hash.update(String(file.bytes));
    hash.update("\n");
  }

  return hash.digest("hex");
};

export const fetchPinnedTokenSource = async (): Promise<PinnedTokenSource> => {
  const scratch = await mkdtemp(path.join(os.tmpdir(), "ui-m3e-androidx-"));
  const repositoryPath = path.join(scratch, "repository");

  try {
    await runGit(["init", "-q", repositoryPath]);
    await runGit([
      "-C",
      repositoryPath,
      "remote",
      "add",
      "origin",
      androidxRepository,
    ]);
    await runGit([
      "-C",
      repositoryPath,
      "fetch",
      "-q",
      "--depth",
      "1",
      "--filter=blob:none",
      "origin",
      pinnedAndroidxCommit,
    ]);

    const fetchedCommit = await runGit([
      "-C",
      repositoryPath,
      "rev-parse",
      "FETCH_HEAD",
    ]);

    if (fetchedCommit !== pinnedAndroidxCommit) {
      throw new Error(
        `pinned commit verification failed: fetch returned ${fetchedCommit}`
      );
    }

    await runGit(["-C", repositoryPath, "sparse-checkout", "init", "--cone"]);
    await runGit([
      "-C",
      repositoryPath,
      "sparse-checkout",
      "set",
      pinnedTokenDirectory,
    ]);
    await runGit(["-C", repositoryPath, "checkout", "-q", "FETCH_HEAD"]);

    const checkedOutCommit = await runGit([
      "-C",
      repositoryPath,
      "rev-parse",
      "HEAD",
    ]);

    if (checkedOutCommit !== pinnedAndroidxCommit) {
      throw new Error(
        `pinned commit verification failed: checkout is ${checkedOutCommit}`
      );
    }

    const tree = await runGit([
      "-C",
      repositoryPath,
      "rev-parse",
      `FETCH_HEAD:${pinnedTokenDirectory}`,
    ]);
    const directoryPath = path.join(repositoryPath, pinnedTokenDirectory);
    const entries = await readdir(directoryPath, { withFileTypes: true });
    const fileNames = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".kt"))
      .map((entry) => entry.name)
      .toSorted((first, second) => first.localeCompare(second));

    if (
      entries.some((entry) => !entry.isFile() || !entry.name.endsWith(".kt")) ||
      fileNames.length !== expectedTokenFileCount
    ) {
      throw new Error(
        `pinned token directory must contain exactly ${String(expectedTokenFileCount)} Kotlin files; found ${String(fileNames.length)}`
      );
    }

    const files = await Promise.all(
      fileNames.map(async (fileName): Promise<PinnedSourceFile> => {
        const relativePath = `${pinnedTokenDirectory}/${fileName}`;
        const bytes = await readFile(path.join(directoryPath, fileName));

        return {
          bytes: bytes.byteLength,
          content: bytes.toString("utf-8"),
          path: relativePath,
          sha256: sha256(bytes),
        };
      })
    );

    return {
      aggregateSha256: aggregateSourceChecksum(files),
      commit: pinnedAndroidxCommit,
      directory: pinnedTokenDirectory,
      files,
      repository: androidxRepository,
      tree,
    };
  } finally {
    await rm(scratch, { force: true, recursive: true });
  }
};
