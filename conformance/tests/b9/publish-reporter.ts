// oxlint-disable eslint/class-methods-use-this
import type { Stats } from "node:fs";
import { rename, rm, stat } from "node:fs/promises";
import process from "node:process";

import type { FullResult, Reporter } from "@playwright/test/reporter";

import { b9OutputPath, b9PendingOutputPath } from "./output.js";

const pathStats = async (target: string): Promise<Stats | undefined> => {
  try {
    return await stat(target);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
};

class B9PublishReporter implements Reporter {
  private observedTest = false;
  private runStartedAtMs = 0;

  printsToStdio = (): boolean => false;

  onBegin = (): void => {
    this.runStartedAtMs = Date.now();
  };

  onTestBegin = (): void => {
    this.observedTest = true;
  };

  onEnd = async (result: FullResult): Promise<void> => {
    if (!this.observedTest) {
      return;
    }

    const outputPath = b9OutputPath();
    const pendingOutputPath = b9PendingOutputPath(process.pid, outputPath);
    const pendingStats = await pathStats(pendingOutputPath);
    if (pendingStats === undefined) {
      return;
    }

    if (pendingStats.mtimeMs < this.runStartedAtMs) {
      console.info(
        `B9 stale staged measurement artifact ignored at ${pendingOutputPath}.`
      );
      return;
    }

    if (result.status === "passed") {
      await rename(pendingOutputPath, outputPath);
      console.info(`B9 measurement artifact published to ${outputPath}.`);
      return;
    }

    await rm(pendingOutputPath, { force: true });
    console.info(
      `B9 measurement artifact not published to ${outputPath}: Playwright finished with status ${result.status}.`
    );
  };
}

export default B9PublishReporter;
