import path from "node:path";
import process from "node:process";

import {
  checkIntakeArtifacts,
  generateIntakeArtifacts,
  writeIntakeArtifacts,
} from "./intake-core.ts";
import type { IntakeGeneration } from "./intake-core.ts";

interface CliOptions {
  readonly command: "check" | "generate" | "help";
  readonly referenceRoot: string;
}

const usage = [
  "usage: node tools/intake/intake.ts <generate|check> [--reference-root <path>]",
  "  generate  fetch the pinned sources and rewrite reference/values",
  "  check     fetch the pinned sources and compare reference/values byte for byte",
].join("\n");

const parseArguments = (arguments_: readonly string[]): CliOptions => {
  const [commandArgument, ...rest] = arguments_;

  if (
    commandArgument !== "check" &&
    commandArgument !== "generate" &&
    commandArgument !== "help" &&
    commandArgument !== "--help" &&
    commandArgument !== "-h"
  ) {
    throw new Error(usage);
  }

  const command =
    commandArgument === "--help" || commandArgument === "-h"
      ? "help"
      : commandArgument;
  let referenceRoot = path.resolve(process.cwd(), "reference");

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];

    if (argument !== "--reference-root") {
      throw new Error(`unsupported argument ${argument}\n${usage}`);
    }

    const value = rest[index + 1];

    if (value === undefined || value.startsWith("--")) {
      throw new Error(`--reference-root requires a path\n${usage}`);
    }

    referenceRoot = path.resolve(process.cwd(), value);
    index += 1;
  }

  return { command, referenceRoot };
};

const printSummary = (generation: IntakeGeneration): void => {
  const { counts } = generation.emission;

  console.log(`pinned commit: ${generation.source.commit}`);
  console.log(`token files: ${String(counts.sourceFiles)}`);
  console.log(`parsed declarations: ${String(counts.declarations)}`);
  console.log(`unknown token forms: ${String(counts.unknownTokenForms)}`);
  console.log(`source aggregate sha256: ${generation.source.aggregateSha256}`);
  console.log(`output tokens: ${String(counts.outputTokens)}`);
};

try {
  const options = parseArguments(process.argv.slice(2));

  if (options.command === "help") {
    console.log(usage);
  } else if (options.command === "generate") {
    const generation = await generateIntakeArtifacts(options.referenceRoot);
    await writeIntakeArtifacts(
      options.referenceRoot,
      generation.emission.artifacts
    );
    printSummary(generation);
    console.log(
      `wrote ${String(generation.emission.artifacts.length)} artifacts to ${path.join(options.referenceRoot, "values", "generated")}`
    );
  } else {
    const result = await checkIntakeArtifacts(options.referenceRoot);
    printSummary(result.generation);

    if (result.mismatches.length === 0) {
      console.log(
        `byte-for-byte agreement: ${String(result.generation.emission.artifacts.length)} artifacts in reference/values/generated`
      );
    } else {
      for (const mismatch of result.mismatches) {
        console.error(mismatch.message);
      }

      console.error(
        `intake check failed: ${String(result.mismatches.length)} mismatch${result.mismatches.length === 1 ? "" : "es"}`
      );
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
