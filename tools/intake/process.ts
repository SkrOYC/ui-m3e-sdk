import { spawn } from "node:child_process";
import { once } from "node:events";
import type { Readable } from "node:stream";
import { text } from "node:stream/consumers";

export interface ProcessOutput {
  readonly stderr: string;
  readonly stdout: string;
}

export interface ProcessOptions {
  readonly cwd?: string;
}

const requireReadable = (stream: Readable | null, label: string): Readable => {
  if (stream === null) {
    throw new Error(`process ${label} stream is unavailable`);
  }

  return stream;
};

const utf8Stream = async (stream: Readable): Promise<string> =>
  await text(stream);

export const runProcess = async (
  executable: string,
  arguments_: readonly string[],
  options: ProcessOptions = {}
): Promise<ProcessOutput> => {
  const child = spawn(executable, arguments_, {
    cwd: options.cwd,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stdout = utf8Stream(requireReadable(child.stdout, "stdout"));
  const stderr = utf8Stream(requireReadable(child.stderr, "stderr"));
  const closeOutcome = once(child, "close").then((values) => ({
    kind: "close" as const,
    values: values as unknown[],
  }));
  const errorOutcome = once(child, "error").then((values) => ({
    kind: "error" as const,
    values: values as unknown[],
  }));
  const outcome = await Promise.race([closeOutcome, errorOutcome]);
  const [stdoutText, stderrText] = await Promise.all([stdout, stderr]);

  if (outcome.kind === "error") {
    const [error] = outcome.values;
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `${executable} ${arguments_.join(" ")} could not run: ${message}`,
      { cause: error }
    );
  }

  const [code, signal] = outcome.values;

  if (typeof code !== "number") {
    const signalText = typeof signal === "string" ? signal : "unknown";
    throw new TypeError(
      `${executable} ${arguments_.join(" ")} terminated by signal ${signalText}`
    );
  }

  if (code !== 0) {
    const details = [stderrText.trim(), stdoutText.trim()]
      .filter((output) => output.length > 0)
      .join("\n");
    throw new Error(
      `${executable} ${arguments_.join(" ")} failed with exit code ${String(code)}${details.length === 0 ? "" : `\n${details}`}`
    );
  }

  return { stderr: stderrText, stdout: stdoutText };
};
