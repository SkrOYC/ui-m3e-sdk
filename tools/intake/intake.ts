import path from "node:path";
import process from "node:process";

import {
  checkCompleteIntakeArtifacts,
  generateCompleteIntakeArtifacts,
  writeCompleteIntakeArtifacts,
} from "./intake-core.ts";
import type { CompleteIntakeGeneration } from "./intake-core.ts";

interface CliOptions {
  readonly command: "check" | "generate" | "help";
  readonly referenceRoot: string;
}

const usage = [
  "usage: node tools/intake/intake.ts <generate|check> [--reference-root <path>]",
  "  generate  fetch the pinned sources and rewrite reference/values and reference/shapes",
  "  check     fetch the pinned sources and compare reference/values and reference/shapes byte for byte",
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

const printSummary = (generation: CompleteIntakeGeneration): void => {
  const valueCounts = generation.values.emission.counts;
  const shapeCounts = generation.shapes.counts;

  console.log(`pinned commit: ${generation.values.source.commit}`);
  console.log(`token files: ${String(valueCounts.sourceFiles)}`);
  console.log(`parsed declarations: ${String(valueCounts.declarations)}`);
  console.log(`unknown token forms: ${String(valueCounts.unknownTokenForms)}`);
  console.log(
    `source aggregate sha256: ${generation.values.source.aggregateSha256}`
  );
  console.log(`output tokens: ${String(valueCounts.outputTokens)}`);
  console.log(
    `shape upstream source files: ${String(shapeCounts.upstreamSourceFiles)}`
  );
  console.log(`shapes: ${String(shapeCounts.shapes)}`);
  console.log(`shape cubics: ${String(shapeCounts.shapeCubics)}`);
  console.log(`morph sequences: ${String(shapeCounts.morphSequences)}`);
  console.log(`morph pairs: ${String(shapeCounts.morphPairs)}`);
  console.log(
    `progress samples per morph: ${String(shapeCounts.progressSamplesPerMorph)}`
  );
  console.log(`morph samples: ${String(shapeCounts.morphSamples)}`);
  console.log(`morph sample cubics: ${String(shapeCounts.morphSampleCubics)}`);
};

try {
  const options = parseArguments(process.argv.slice(2));

  if (options.command === "help") {
    console.log(usage);
  } else if (options.command === "generate") {
    const generation = await generateCompleteIntakeArtifacts(
      options.referenceRoot
    );
    await writeCompleteIntakeArtifacts(options.referenceRoot, generation);
    printSummary(generation);
    console.log(
      `wrote ${String(generation.values.emission.artifacts.length)} artifacts to ${path.join(options.referenceRoot, "values", "generated")}`
    );
    console.log(
      `wrote ${String(generation.shapes.artifacts.length)} artifacts to ${path.join(options.referenceRoot, "shapes", "generated")}`
    );
  } else {
    const result = await checkCompleteIntakeArtifacts(options.referenceRoot);
    printSummary(result.generation);
    const mismatchCount =
      result.valueResult.mismatches.length +
      result.shapeResult.mismatches.length;

    if (mismatchCount === 0) {
      console.log(
        `byte-for-byte agreement: ${String(result.generation.values.emission.artifacts.length)} artifacts in reference/values/generated`
      );
      console.log(
        `byte-for-byte agreement: ${String(result.generation.shapes.artifacts.length)} artifacts in reference/shapes/generated`
      );
      console.log("byte-for-byte agreement: token values and shape vectors");
    } else {
      for (const mismatch of result.valueResult.mismatches) {
        console.error(`reference/values/generated: ${mismatch.message}`);
      }

      for (const mismatch of result.shapeResult.mismatches) {
        console.error(`reference/shapes/generated: ${mismatch.message}`);
      }

      console.error(
        `intake check failed: ${String(mismatchCount)} mismatch${mismatchCount === 1 ? "" : "es"}`
      );
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
