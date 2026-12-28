import type { Stats } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { assembleBlindedPrompts } from "./blinding.ts";
import type { BlindedArm, BlindKey } from "./blinding.ts";
import { loadTaskFixtures } from "./fixture.ts";
import type { TaskFixture } from "./fixture.ts";
import { createProcessRunner, scoreCandidate } from "./scorer.ts";
import type { ScoreSummary } from "./scorer.ts";

interface CliOptions {
  readonly dryRun: boolean;
  readonly fixture?: string;
  readonly help: boolean;
  readonly json: boolean;
  readonly scoreDir?: string;
}

interface FixtureSummary {
  readonly arms: readonly BlindedArm[];
  readonly blindKey: BlindKey;
  readonly category: string;
  readonly id: string;
  readonly proseFiles: readonly string[];
  readonly title: string;
}

interface EvalSummary {
  readonly fixtureCount: number;
  readonly fixtures: readonly FixtureSummary[];
  readonly mode: "dry-run" | "score";
  readonly root: string;
  readonly score?: ScoreSummary;
}

const usage = `Usage
  pnpm eval:prose [--dry-run] [--fixture ID] [--json]
  pnpm eval:prose --score-dir DIR [--fixture ID] [--json]

Options
  --dry-run        Validate fixtures and assemble blinded prompts without scoring
  --fixture ID     Restrict the run to one fixture id
  --score-dir DIR  Score candidate solutions in DIR with pnpm typecheck, pnpm lint, and pnpm test
  --json           Print the structured summary as JSON
  --help           Show usage
`;

const root = path.resolve(import.meta.dirname, "../..");
const fixturesDirectory = path.join(import.meta.dirname, "fixtures");

const parseArguments = (arguments_: readonly string[]): CliOptions => {
  try {
    const { values } = parseArgs({
      allowPositionals: false,
      args: arguments_,
      options: {
        "dry-run": { default: false, type: "boolean" },
        fixture: { type: "string" },
        help: { default: false, type: "boolean" },
        json: { default: false, type: "boolean" },
        "score-dir": { type: "string" },
      },
    });
    return {
      dryRun: values["dry-run"],
      fixture: values.fixture,
      help: values.help,
      json: values.json,
      scoreDir: values["score-dir"],
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${message}\n\n${usage}`, { cause: error });
  }
};

const readProseDocument = async (
  fixture: TaskFixture,
  relativePath: string
): Promise<string> => {
  const absolutePath = path.join(root, relativePath);
  let fileStats: Stats;
  try {
    fileStats = await stat(absolutePath);
  } catch (error: unknown) {
    throw new Error(
      `Fixture ${fixture.id} references missing prose file ${relativePath}`,
      { cause: error }
    );
  }
  if (!fileStats.isFile()) {
    throw new Error(
      `Fixture ${fixture.id} references prose path ${relativePath}, which is not a file`
    );
  }
  return await readFile(absolutePath, "utf-8");
};

const readFixtureProse = async (
  fixture: TaskFixture
): Promise<Readonly<Record<string, string>>> => {
  const entries = await Promise.all(
    fixture.proseFiles.map(async (relativePath) => {
      const content = await readProseDocument(fixture, relativePath);
      return [relativePath, content] as const;
    })
  );
  return Object.fromEntries(entries);
};

const printSummary = (summary: EvalSummary): void => {
  const modeLabel = summary.mode === "score" ? "scored" : "dry run";
  const fixtureLabel = summary.fixtureCount === 1 ? "fixture" : "fixtures";
  const lines = [
    `blinded prose evaluations: ${String(summary.fixtureCount)} ${fixtureLabel} (${modeLabel})`,
    `root: ${summary.root}`,
  ];
  for (const fixture of summary.fixtures) {
    lines.push(
      `- [${fixture.category}] ${fixture.id}: ${fixture.title}`,
      `  prose files: ${fixture.proseFiles.join(", ")}`
    );
    for (const arm of fixture.arms) {
      lines.push(
        `  arm ${arm.armId}: ${String(arm.prompt.length)} chars, sha256 ${arm.promptSha256}`
      );
    }
    lines.push(
      `  blind key: ${fixture.blindKey.entries
        .map((entry) => `${entry.armId}=${entry.variant}`)
        .join(", ")}`
    );
  }
  if (summary.score !== undefined) {
    const { errored, failed, passed, score, status, total } = summary.score;
    lines.push(
      `score: ${status} (${String(passed)}/${String(total)}, ratio ${String(score)}; failed=${String(failed)}, errored=${String(errored)})`
    );
    for (const check of summary.score.checks) {
      const detail =
        check.error === undefined
          ? `exit ${String(check.exitCode)}`
          : `exit ${String(check.exitCode)}: ${check.error}`;
      lines.push(`  ${check.name}: ${check.status} (${detail})`);
    }
  }
  process.stdout.write(`${lines.join("\n")}\n`);
};

const main = async (): Promise<number> => {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage);
    return 0;
  }
  const allFixtures = await loadTaskFixtures(fixturesDirectory);
  const fixtures =
    options.fixture === undefined
      ? allFixtures
      : allFixtures.filter((fixture) => fixture.id === options.fixture);
  if (fixtures.length === 0) {
    const available = allFixtures.map((fixture) => fixture.id).join(", ");
    throw new Error(
      `Unknown fixture ${options.fixture ?? ""}. Available fixtures: ${available}`
    );
  }
  const fixtureSummaries = await Promise.all(
    fixtures.map(async (fixture) => {
      const documents = await readFixtureProse(fixture);
      const assembly = assembleBlindedPrompts(fixture, [
        { documents: {}, name: "baseline" },
        { documents, name: "candidate" },
      ]);
      return {
        arms: assembly.arms,
        blindKey: assembly.blindKey,
        category: fixture.category,
        id: fixture.id,
        proseFiles: fixture.proseFiles,
        title: fixture.title,
      };
    })
  );
  let score: ScoreSummary | undefined;
  if (options.scoreDir !== undefined) {
    const scoreRoot = path.resolve(process.cwd(), options.scoreDir);
    const scoreStats = await stat(scoreRoot).catch((error: unknown) => {
      throw new Error(`Score directory ${options.scoreDir} does not exist`, {
        cause: error,
      });
    });
    if (!scoreStats.isDirectory()) {
      throw new Error(`Score path ${options.scoreDir} is not a directory`);
    }
    if (!options.dryRun) {
      score = await scoreCandidate({
        cwd: scoreRoot,
        runner: createProcessRunner(),
      });
    }
  }
  const summary: EvalSummary =
    score === undefined
      ? {
          fixtureCount: fixtureSummaries.length,
          fixtures: fixtureSummaries,
          mode: "dry-run",
          root,
        }
      : {
          fixtureCount: fixtureSummaries.length,
          fixtures: fixtureSummaries,
          mode: "score",
          root,
          score,
        };
  if (options.json) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } else {
    printSummary(summary);
  }
  return score !== undefined && score.status !== "passed" ? 1 : 0;
};

try {
  process.exitCode = await main();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}
