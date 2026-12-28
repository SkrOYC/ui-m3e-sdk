import { spawn } from "node:child_process";
import { once } from "node:events";
import type { Readable } from "node:stream";
import { text } from "node:stream/consumers";

export type EvaluationCheckName = "typecheck" | "lint" | "test";

export interface EvaluationCheck {
  readonly args: readonly string[];
  readonly command: string;
  readonly name: EvaluationCheckName;
}

export const evaluationChecks: readonly EvaluationCheck[] = [
  { args: ["typecheck"], command: "pnpm", name: "typecheck" },
  { args: ["lint"], command: "pnpm", name: "lint" },
  { args: ["test"], command: "pnpm", name: "test" },
];

export interface CommandExecution {
  readonly check: EvaluationCheck;
  readonly cwd: string;
}

export interface CommandResult {
  readonly exitCode: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

export interface CommandRunner {
  readonly run: (
    execution: CommandExecution
  ) => Promise<CommandResult> | CommandResult;
}

export type CheckStatus = "passed" | "failed" | "errored";

export interface CheckScore {
  readonly command: string;
  readonly error?: string;
  readonly exitCode: number | null;
  readonly name: EvaluationCheckName;
  readonly status: CheckStatus;
  readonly stderr: string;
  readonly stdout: string;
}

export type ScoreStatus = "passed" | "partial" | "failed";

export interface ScoreSummary {
  readonly checks: readonly CheckScore[];
  readonly cwd: string;
  readonly errored: number;
  readonly failed: number;
  readonly passed: number;
  readonly score: number;
  readonly status: ScoreStatus;
  readonly total: number;
}

export interface ScoreOptions {
  readonly checks?: readonly EvaluationCheck[];
  readonly cwd: string;
  readonly runner: CommandRunner;
}

const streamText = async (stream: Readable | null): Promise<string> =>
  stream === null ? "" : await text(stream);

const commandLabel = (check: EvaluationCheck): string =>
  [check.command, ...check.args].join(" ");

const scoreCheck = async (
  check: EvaluationCheck,
  cwd: string,
  runner: CommandRunner
): Promise<CheckScore> => {
  const command = commandLabel(check);
  try {
    const result = await runner.run({ check, cwd });
    if (result.exitCode === 0) {
      return {
        command,
        exitCode: 0,
        name: check.name,
        status: "passed",
        stderr: result.stderr,
        stdout: result.stdout,
      };
    }
    if (result.exitCode === null) {
      return {
        command,
        error: `${command} terminated without an exit code`,
        exitCode: null,
        name: check.name,
        status: "errored",
        stderr: result.stderr,
        stdout: result.stdout,
      };
    }
    return {
      command,
      exitCode: result.exitCode,
      name: check.name,
      status: "failed",
      stderr: result.stderr,
      stdout: result.stdout,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      command,
      error: message,
      exitCode: null,
      name: check.name,
      status: "errored",
      stderr: "",
      stdout: "",
    };
  }
};

const runChecks = async (
  checks: readonly EvaluationCheck[],
  index: number,
  cwd: string,
  runner: CommandRunner
): Promise<readonly CheckScore[]> => {
  const check = checks[index];
  if (check === undefined) {
    return [];
  }
  const score = await scoreCheck(check, cwd, runner);
  const remaining = await runChecks(checks, index + 1, cwd, runner);
  return [score, ...remaining];
};

export const createProcessRunner = (): CommandRunner => ({
  run: async ({ check, cwd }: CommandExecution): Promise<CommandResult> => {
    const child = spawn(check.command, check.args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const stdoutPromise = streamText(child.stdout);
    const stderrPromise = streamText(child.stderr);
    const outcome = await Promise.race([
      once(child, "close").then((values) => ({
        code: (values as unknown[])[0],
        kind: "close" as const,
      })),
      once(child, "error").then((values) => ({
        error: (values as unknown[])[0],
        kind: "error" as const,
      })),
    ]);
    const [stdout, stderr] = await Promise.all([stdoutPromise, stderrPromise]);
    if (outcome.kind === "error") {
      const message =
        outcome.error instanceof Error
          ? outcome.error.message
          : String(outcome.error);
      throw new Error(`${commandLabel(check)} could not run: ${message}`, {
        cause: outcome.error,
      });
    }
    const exitCode = typeof outcome.code === "number" ? outcome.code : null;
    return { exitCode, stderr, stdout };
  },
});

export const scoreCandidate = async ({
  checks = evaluationChecks,
  cwd,
  runner,
}: ScoreOptions): Promise<ScoreSummary> => {
  const results = await runChecks(checks, 0, cwd, runner);
  const passed = results.filter((result) => result.status === "passed").length;
  const failed = results.filter((result) => result.status === "failed").length;
  const errored = results.filter(
    (result) => result.status === "errored"
  ).length;
  const total = results.length;
  const score = total === 0 ? 0 : passed / total;
  const statusFor = (): ScoreStatus => {
    if (total > 0 && passed === total) {
      return "passed";
    }
    return passed === 0 ? "failed" : "partial";
  };
  const status = statusFor();
  return {
    checks: results,
    cwd,
    errored,
    failed,
    passed,
    score,
    status,
    total,
  };
};
