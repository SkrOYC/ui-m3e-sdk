import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const repositoryRoot = fileURLToPath(
  new URL("../../..", import.meta.url)
);

export const b9OutputPath = (): string =>
  path.resolve(
    repositoryRoot,
    process.env.B9_OUTPUT ?? "reference/readiness/b9/latest-run.json"
  );

export const b9PendingOutputPath = (
  runnerPid: number,
  outputPath = b9OutputPath()
): string => `${outputPath}.pending-${runnerPid}`;
