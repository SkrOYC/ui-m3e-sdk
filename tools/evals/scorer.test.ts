import { describe, expect, it } from "vitest";

import { evaluationChecks, scoreCandidate } from "./scorer.ts";
import type {
  CommandExecution,
  CommandResult,
  CommandRunner,
} from "./scorer.ts";

const ok = (stdout = ""): CommandResult => ({
  exitCode: 0,
  stderr: "",
  stdout,
});

const runnerFrom = (
  outcomes: Readonly<Record<string, CommandResult | Error>>
): { readonly calls: CommandExecution[]; readonly runner: CommandRunner } => {
  const calls: CommandExecution[] = [];
  return {
    calls,
    runner: {
      run: (execution) => {
        calls.push(execution);
        const outcome = outcomes[execution.check.name];
        if (outcome instanceof Error) {
          throw outcome;
        }
        return outcome ?? { exitCode: 1, stderr: "missing result", stdout: "" };
      },
    },
  };
};

const summaryCounts = (
  summary: Awaited<ReturnType<typeof scoreCandidate>>
) => ({
  errored: summary.errored,
  failed: summary.failed,
  passed: summary.passed,
  score: summary.score,
  status: summary.status,
  total: summary.total,
});

describe("deterministic prose evaluation scorer", () => {
  it("defines pnpm typecheck, pnpm lint, and pnpm test checks", () => {
    expect(
      evaluationChecks.map(
        (check) => `${check.command} ${check.args.join(" ")}`
      )
    ).toStrictEqual(["pnpm typecheck", "pnpm lint", "pnpm test"]);
  });

  it("passes when typecheck, lint, and test all exit zero", async () => {
    const { calls, runner } = runnerFrom({
      lint: ok("lint ok"),
      test: ok("tests ok"),
      typecheck: ok("types ok"),
    });
    const summary = await scoreCandidate({ cwd: "/candidate", runner });

    expect(
      calls.map(
        ({ check, cwd }) => `${cwd}:${check.command} ${check.args.join(" ")}`
      )
    ).toStrictEqual([
      "/candidate:pnpm typecheck",
      "/candidate:pnpm lint",
      "/candidate:pnpm test",
    ]);
    expect(summaryCounts(summary)).toStrictEqual({
      errored: 0,
      failed: 0,
      passed: 3,
      score: 1,
      status: "passed",
      total: 3,
    });
    expect(
      summary.checks.map(({ exitCode, name, status, stdout }) => ({
        exitCode,
        name,
        status,
        stdout,
      }))
    ).toStrictEqual([
      { exitCode: 0, name: "typecheck", status: "passed", stdout: "types ok" },
      { exitCode: 0, name: "lint", status: "passed", stdout: "lint ok" },
      { exitCode: 0, name: "test", status: "passed", stdout: "tests ok" },
    ]);
  });

  it("reports partial failures and still runs every check", async () => {
    const { calls, runner } = runnerFrom({
      lint: { exitCode: 1, stderr: "lint failed", stdout: "" },
      test: ok(),
      typecheck: ok(),
    });
    const summary = await scoreCandidate({ cwd: "/candidate", runner });

    expect(calls.map(({ check }) => check.name)).toStrictEqual([
      "typecheck",
      "lint",
      "test",
    ]);
    expect(summaryCounts(summary)).toStrictEqual({
      errored: 0,
      failed: 1,
      passed: 2,
      score: 2 / 3,
      status: "partial",
      total: 3,
    });
    expect(
      summary.checks.map(({ exitCode, name, status, stderr }) => ({
        exitCode,
        name,
        status,
        stderr,
      }))
    ).toStrictEqual([
      { exitCode: 0, name: "typecheck", status: "passed", stderr: "" },
      {
        exitCode: 1,
        name: "lint",
        status: "failed",
        stderr: "lint failed",
      },
      { exitCode: 0, name: "test", status: "passed", stderr: "" },
    ]);
  });

  it("reports failure when every check fails", async () => {
    const failure: CommandResult = {
      exitCode: 2,
      stderr: "failed",
      stdout: "",
    };
    const { runner } = runnerFrom({
      lint: failure,
      test: failure,
      typecheck: failure,
    });
    const summary = await scoreCandidate({ cwd: "/candidate", runner });

    expect(summaryCounts(summary)).toStrictEqual({
      errored: 0,
      failed: 3,
      passed: 0,
      score: 0,
      status: "failed",
      total: 3,
    });
  });

  it("records command errors without aborting remaining checks", async () => {
    const { calls, runner } = runnerFrom({
      lint: ok(),
      test: { exitCode: null, stderr: "", stdout: "" },
      typecheck: new Error("spawn pnpm ENOENT"),
    });
    const summary = await scoreCandidate({ cwd: "/candidate", runner });

    expect(calls).toHaveLength(3);
    expect(summaryCounts(summary)).toStrictEqual({
      errored: 2,
      failed: 0,
      passed: 1,
      score: 1 / 3,
      status: "partial",
      total: 3,
    });
    expect(
      summary.checks.map(({ error, exitCode, name, status }) => ({
        error: error ?? null,
        exitCode,
        name,
        status,
      }))
    ).toStrictEqual([
      {
        error: "spawn pnpm ENOENT",
        exitCode: null,
        name: "typecheck",
        status: "errored",
      },
      { error: null, exitCode: 0, name: "lint", status: "passed" },
      {
        error: "pnpm test terminated without an exit code",
        exitCode: null,
        name: "test",
        status: "errored",
      },
    ]);
  });

  it("catches synchronous runner throws", async () => {
    const runner: CommandRunner = {
      run: () => {
        throw new Error("runner exploded");
      },
    };
    const summary = await scoreCandidate({
      checks: evaluationChecks.slice(0, 1),
      cwd: "/candidate",
      runner,
    });

    expect(summaryCounts(summary)).toStrictEqual({
      errored: 1,
      failed: 0,
      passed: 0,
      score: 0,
      status: "failed",
      total: 1,
    });
    expect(summary.checks[0]?.error).toBe("runner exploded");
  });
});
