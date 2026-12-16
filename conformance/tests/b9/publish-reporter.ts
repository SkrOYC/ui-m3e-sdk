// oxlint-disable eslint/class-methods-use-this
import { access, rename, rm } from "node:fs/promises";
import process from "node:process";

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

  onTestBegin = (): void => {
    this.observedTest = true;
  };

  onEnd = async (result: FullResult): Promise<void> => {
    if (!this.observedTest) {
      return;
    }

    const outputPath = b9OutputPath();
    const pendingOutputPath = b9PendingOutputPath(process.pid, outputPath);
    if (!(await pathExists(pendingOutputPath))) {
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
