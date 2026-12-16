// oxlint-disable eslint/class-methods-use-this
import { rmSync } from "node:fs";
import { access, rename, rm } from "node:fs/promises";

import type { FullResult, Reporter } from "@playwright/test/reporter";

import { b9OutputPath, b9PendingOutputPath } from "./output.js";

const pathExists = async (target: string): Promise<boolean> => {
  try {
    await access(target);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
};

class B9PublishReporter implements Reporter {
  private observedTest = false;

  printsToStdio = (): boolean => false;

  onBegin = (): void => {
    rmSync(b9PendingOutputPath(), { force: true });
  };

  onTestBegin = (): void => {
    this.observedTest = true;
  };

  onEnd = async (result: FullResult): Promise<void> => {
    const outputPath = b9OutputPath();
    const pendingOutputPath = b9PendingOutputPath(outputPath);
    if (result.status === "passed") {
      if (await pathExists(pendingOutputPath)) {
        await rename(pendingOutputPath, outputPath);
        console.info(`B9 measurement artifact published to ${outputPath}.`);
      } else if (this.observedTest) {
        console.info(
          `B9 measurement artifact not published to ${outputPath}: no complete staged result exists.`
        );
      }
      return;
    }

    await rm(pendingOutputPath, { force: true });
    console.info(
      `B9 measurement artifact not published to ${outputPath}: Playwright finished with status ${result.status}.`
    );
  };
}

export default B9PublishReporter;
