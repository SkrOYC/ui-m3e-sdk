import { constants } from "node:fs";
import {
  access,
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

import {
  compareArtifactDirectory,
  isRecord,
  writeArtifactDirectory,
} from "./artifact-diff.ts";
import type { CheckMismatch, IntakeArtifact } from "./artifact-diff.ts";
import { sha256Hex } from "./hash.ts";
import { stableJson } from "./json.ts";
import { pinnedAndroidxCommit } from "./pinned-source.ts";
import { runProcess } from "./process.ts";
import type { ProcessOutput } from "./process.ts";

interface PinnedComposeFile {
  readonly path: string;
  readonly role: "compiled" | "morph-coverage";
  readonly sha256: string;
}

interface ComposeInputFile extends PinnedComposeFile {
  readonly absolutePath: string;
  readonly bytes: number;
  readonly content: string;
  readonly url: string;
}

interface GraphicsInputFile {
  readonly absolutePath: string;
  readonly bytes: number;
  readonly path: string;
  readonly role: "common" | "jvm" | "native-unused";
  readonly sha256: string;
}

interface GraphicsInputs {
  readonly commonFormatPath: string;
  readonly compileFiles: readonly GraphicsInputFile[];
  readonly files: readonly GraphicsInputFile[];
  readonly sourceJar: {
    readonly bytes: number;
    readonly sha256: string;
    readonly url: string;
  };
  readonly unusedFiles: readonly GraphicsInputFile[];
}

interface PinnedGlueArtifact {
  readonly artifact: string;
  readonly fileName: string;
  readonly id: string;
  readonly kind: "aar" | "jar";
  readonly sha256: string;
  readonly url: string;
}

interface GlueInput extends PinnedGlueArtifact {
  readonly bytes: number;
  readonly classpathEntry: string;
  readonly extractedClassesJar?: {
    readonly bytes: number;
    readonly sha256: string;
  };
}

interface ShapeTools {
  readonly jarExecutable: string;
  readonly jarVersion: string;
  readonly javaExecutable: string;
  readonly javaVersion: string;
  readonly kotlinExecutable: string;
  readonly kotlinVersion: string;
  readonly plugin: {
    readonly bytes: number;
    readonly fileName: string;
    readonly path: string;
    readonly sha256: string;
  };
  readonly stdlib: {
    readonly bytes: number;
    readonly fileName: string;
    readonly path: string;
    readonly sha256: string;
  };
}

interface RunnerCounts {
  readonly morphPairs: number;
  readonly morphSampleCubics: number;
  readonly morphSamples: number;
  readonly morphSequences: number;
  readonly progressSamplesPerMorph: number;
  readonly shapeCubics: number;
  readonly shapes: number;
}

export interface ShapeVectorCounts {
  readonly composeCompiledSourceFiles: number;
  readonly composeCoverageSourceFiles: number;
  readonly glueArtifacts: number;
  readonly graphicsSourceFiles: number;
  readonly morphPairs: number;
  readonly morphSampleCubics: number;
  readonly morphSamples: number;
  readonly morphSequences: number;
  readonly progressSamplesPerMorph: number;
  readonly shapeCubics: number;
  readonly shapes: number;
  readonly upstreamSourceFiles: number;
  readonly verifiedPinnedDownloads: number;
}

export interface ShapeVectorGeneration {
  readonly artifacts: readonly IntakeArtifact[];
  readonly counts: ShapeVectorCounts;
}

export interface ShapeVectorCheckResult {
  readonly generation: ShapeVectorGeneration;
  readonly mismatches: readonly CheckMismatch[];
}

interface LoadingIndicatorCoverage {
  readonly determinateShapeNames: readonly string[];
  readonly indeterminateShapeNames: readonly string[];
}

const mavenBaseUrl = "https://dl.google.com/dl/android/maven2";
const androidxRawBaseUrl = `https://raw.githubusercontent.com/androidx/androidx/${pinnedAndroidxCommit}`;
const composeMaterial3BasePath =
  "compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3";
const mainClassName = "uim3e.intake.ShapeVectorRunnerKt";
const numberSerialization =
  "IEEE-754 binary32 values serialized as Kotlin Float.toString shortest round-trip decimal JSON numbers";
const progressSamples = [0, 0.25, 0.5, 0.75, 1] as const;
const shapeArtifactNames = [
  "index.json",
  "morphs.json",
  "provenance.json",
  "shapes.json",
] as const;
const materialShapeReferencePattern =
  /MaterialShapes\.(?<shapeName>[A-Za-z0-9]+)/gu;

const pinnedComposeFiles: readonly PinnedComposeFile[] = [
  {
    path: `${composeMaterial3BasePath}/ExperimentalMaterial3ExpressiveApi.kt`,
    role: "compiled",
    sha256: "5259cb96283e0f601ea6109c7baa2e00e80c90c6f30496fd30b71935f8463627",
  },
  {
    path: `${composeMaterial3BasePath}/MaterialShapes.kt`,
    role: "compiled",
    sha256: "08c29828003344914ee0d6783f213b37caae650175cd004ba321eaf3a7d6e434",
  },
  {
    path: `${composeMaterial3BasePath}/internal/ShapeUtil.kt`,
    role: "compiled",
    sha256: "894f8cc0121eb13b92e7f28aaa06c04a06b89bfbb7d423f09c8787d68b02c0d5",
  },
  {
    path: `${composeMaterial3BasePath}/LoadingIndicator.kt`,
    role: "morph-coverage",
    sha256: "5b369a09cf80401620e49387116dad4d49dd785eb086bd917a1d1f52142ce8b9",
  },
];

const graphicsSourceJar = {
  artifact: "androidx.graphics:graphics-shapes:1.0.1",
  fileName: "graphics-shapes-1.0.1-sources.jar",
  sha256: "80389b7bbb3447bb8a35e92eb9a04c027ee07d9c2f490a153733a908845ee241",
  url: `${mavenBaseUrl}/androidx/graphics/graphics-shapes/1.0.1/graphics-shapes-1.0.1-sources.jar`,
} as const;

const graphicsCommonSourcePaths = [
  "commonMain/androidx/graphics/shapes/CornerRounding.kt",
  "commonMain/androidx/graphics/shapes/Cubic.kt",
  "commonMain/androidx/graphics/shapes/FeatureMapping.kt",
  "commonMain/androidx/graphics/shapes/Features.kt",
  "commonMain/androidx/graphics/shapes/FloatMapping.kt",
  "commonMain/androidx/graphics/shapes/Format.kt",
  "commonMain/androidx/graphics/shapes/Morph.kt",
  "commonMain/androidx/graphics/shapes/Point.kt",
  "commonMain/androidx/graphics/shapes/PolygonMeasure.kt",
  "commonMain/androidx/graphics/shapes/RoundedPolygon.kt",
  "commonMain/androidx/graphics/shapes/Shapes.kt",
  "commonMain/androidx/graphics/shapes/Utils.kt",
] as const;
const graphicsJvmSourcePaths = [
  "jvmMain/androidx/graphics/shapes/Format.jvm.kt",
] as const;
const graphicsUnusedSourcePaths = [
  "nativeMain/androidx/graphics/shapes/Format.native.kt",
] as const;

const pinnedGlueArtifacts: readonly PinnedGlueArtifact[] = [
  {
    artifact: "androidx.compose.runtime:runtime-android:1.12.0",
    fileName: "runtime-android-1.12.0.aar",
    id: "compose-runtime",
    kind: "aar",
    sha256: "4002a4a17696cd182f080fe3663490e4f327f285c569ed844f1c435b8b772ba7",
    url: `${mavenBaseUrl}/androidx/compose/runtime/runtime-android/1.12.0/runtime-android-1.12.0.aar`,
  },
  {
    artifact: "androidx.compose.ui:ui-geometry-android:1.12.0",
    fileName: "ui-geometry-android-1.12.0.aar",
    id: "compose-ui-geometry",
    kind: "aar",
    sha256: "dbcff0026da04ace1871b5dbeb97fd83e15de310bd0bbb0b0aea031fe29c4c7a",
    url: `${mavenBaseUrl}/androidx/compose/ui/ui-geometry-android/1.12.0/ui-geometry-android-1.12.0.aar`,
  },
  {
    artifact: "androidx.compose.ui:ui-graphics-android:1.12.0",
    fileName: "ui-graphics-android-1.12.0.aar",
    id: "compose-ui-graphics",
    kind: "aar",
    sha256: "87e7a805779720bf13a6f46a5a75ad80526d0300dbd3acbf48d2a689f71a1c41",
    url: `${mavenBaseUrl}/androidx/compose/ui/ui-graphics-android/1.12.0/ui-graphics-android-1.12.0.aar`,
  },
  {
    artifact: "androidx.compose.ui:ui-unit-android:1.12.0",
    fileName: "ui-unit-android-1.12.0.aar",
    id: "compose-ui-unit",
    kind: "aar",
    sha256: "932d22c193caa0f7121e705abe8c1d45ecb6505cc1a9981956da4c1fbd5030ee",
    url: `${mavenBaseUrl}/androidx/compose/ui/ui-unit-android/1.12.0/ui-unit-android-1.12.0.aar`,
  },
  {
    artifact: "androidx.compose.ui:ui-util-android:1.12.0",
    fileName: "ui-util-android-1.12.0.aar",
    id: "compose-ui-util",
    kind: "aar",
    sha256: "e7bec48411ba8d894bfcda4e3590b07b4aff5702a8e67b3a6e48eba8e5e531a5",
    url: `${mavenBaseUrl}/androidx/compose/ui/ui-util-android/1.12.0/ui-util-android-1.12.0.aar`,
  },
  {
    artifact: "androidx.annotation:annotation-jvm:1.8.1",
    fileName: "annotation-jvm-1.8.1.jar",
    id: "androidx-annotation",
    kind: "jar",
    sha256: "9aab326d9492800991854360ac248f493ce7f7c3183519309b78ace9e240f6f6",
    url: `${mavenBaseUrl}/androidx/annotation/annotation-jvm/1.8.1/annotation-jvm-1.8.1.jar`,
  },
  {
    artifact: "androidx.collection:collection-jvm:1.4.2",
    fileName: "collection-jvm-1.4.2.jar",
    id: "androidx-collection",
    kind: "jar",
    sha256: "984ce9bd780055eafb8a105aca3f514686bf7b1b6272ec7c645a98ce40fc7db4",
    url: `${mavenBaseUrl}/androidx/collection/collection-jvm/1.4.2/collection-jvm-1.4.2.jar`,
  },
];

const expectedIndeterminateShapeNames = [
  "SoftBurst",
  "Cookie9Sided",
  "Pentagon",
  "Pill",
  "Sunny",
  "Cookie4Sided",
  "Oval",
] as const;
const expectedDeterminateShapeNames = ["Circle", "SoftBurst"] as const;

const compareStrings = (first: string, second: string): number => {
  if (first < second) {
    return -1;
  }

  if (first > second) {
    return 1;
  }

  return 0;
};

const sameStrings = (
  first: readonly string[],
  second: readonly string[]
): boolean =>
  first.length === second.length &&
  first.every((value, index) => value === second[index]);

const outputText = (output: ProcessOutput): string =>
  [output.stdout.trim(), output.stderr.trim()]
    .filter((value) => value.length > 0)
    .join("\n");

const downloadPinnedBytes = async (
  url: string,
  expectedSha256: string,
  label: string
): Promise<Buffer> => {
  let response: Response;

  try {
    response = await fetch(url, { redirect: "follow" });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${label} download failed: ${message}`, { cause: error });
  }

  if (!response.ok) {
    throw new Error(
      `${label} download failed with HTTP ${String(response.status)} from ${url}`
    );
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const actualSha256 = sha256Hex(bytes);

  if (actualSha256 !== expectedSha256) {
    throw new Error(
      `${label} sha256 mismatch: expected ${expectedSha256}, downloaded ${actualSha256}; refusing to use substituted input`
    );
  }

  return bytes;
};

const writeDownload = async (
  targetPath: string,
  bytes: Buffer
): Promise<void> => {
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, bytes);
};

const downloadComposeFiles = async (
  scratch: string
): Promise<readonly ComposeInputFile[]> => {
  const files = await Promise.all(
    pinnedComposeFiles.map(async (pin): Promise<ComposeInputFile> => {
      const url = `${androidxRawBaseUrl}/${pin.path}`;
      const bytes = await downloadPinnedBytes(url, pin.sha256, pin.path);
      const absolutePath = path.join(scratch, "compose", pin.path);
      await writeDownload(absolutePath, bytes);
      return {
        ...pin,
        absolutePath,
        bytes: bytes.byteLength,
        content: bytes.toString("utf-8"),
        url,
      };
    })
  );

  return files;
};

const listFilesRecursive = async (
  root: string,
  relativeDirectory = ""
): Promise<readonly string[]> => {
  const directory =
    relativeDirectory === "" ? root : path.join(root, relativeDirectory);
  const dirents = await readdir(directory, { withFileTypes: true });
  const entries = dirents.toSorted((first, second) =>
    compareStrings(first.name, second.name)
  );
  const nestedFiles = await Promise.all(
    entries.map(async (entry): Promise<readonly string[]> => {
      const relativePath =
        relativeDirectory === ""
          ? entry.name
          : `${relativeDirectory}/${entry.name}`;

      if (entry.isDirectory()) {
        return await listFilesRecursive(root, relativePath);
      }

      if (entry.isFile()) {
        return [relativePath];
      }

      return [];
    })
  );

  return nestedFiles.flat();
};

const prepareGraphicsSources = async (
  scratch: string,
  jarExecutable: string
): Promise<GraphicsInputs> => {
  const downloadDirectory = path.join(scratch, "downloads");
  const jarPath = path.join(downloadDirectory, graphicsSourceJar.fileName);
  const jarBytes = await downloadPinnedBytes(
    graphicsSourceJar.url,
    graphicsSourceJar.sha256,
    graphicsSourceJar.artifact
  );
  await writeDownload(jarPath, jarBytes);

  const extractionDirectory = path.join(scratch, "graphics-sources");
  await mkdir(extractionDirectory, { recursive: true });
  await runProcess(jarExecutable, ["xf", jarPath], {
    cwd: extractionDirectory,
  });

  const extractedFiles = await listFilesRecursive(extractionDirectory);
  const kotlinFiles = extractedFiles
    .filter((file) => file.endsWith(".kt"))
    .toSorted(compareStrings);
  const expectedKotlinFiles = [
    ...graphicsCommonSourcePaths,
    ...graphicsJvmSourcePaths,
    ...graphicsUnusedSourcePaths,
  ].toSorted(compareStrings);

  if (!sameStrings(kotlinFiles, expectedKotlinFiles)) {
    throw new Error(
      `${graphicsSourceJar.artifact} source entries differ; expected ${expectedKotlinFiles.join(", ")}, found ${kotlinFiles.join(", ")}`
    );
  }

  const readSource = async (
    relativePath: string,
    role: GraphicsInputFile["role"]
  ): Promise<GraphicsInputFile> => {
    const absolutePath = path.join(extractionDirectory, relativePath);
    const bytes = await readFile(absolutePath);
    return {
      absolutePath,
      bytes: bytes.byteLength,
      path: relativePath,
      role,
      sha256: sha256Hex(bytes),
    };
  };

  const commonFiles = await Promise.all(
    graphicsCommonSourcePaths.map(
      async (file) => await readSource(file, "common")
    )
  );
  const jvmFiles = await Promise.all(
    graphicsJvmSourcePaths.map(async (file) => await readSource(file, "jvm"))
  );
  const unusedFiles = await Promise.all(
    graphicsUnusedSourcePaths.map(
      async (file) => await readSource(file, "native-unused")
    )
  );
  const compileFiles = [...commonFiles, ...jvmFiles];
  const commonFormat = compileFiles.find(
    (file) => file.path === "commonMain/androidx/graphics/shapes/Format.kt"
  );

  if (commonFormat === undefined) {
    throw new Error("graphics-shapes common Format.kt is missing");
  }

  return {
    commonFormatPath: commonFormat.absolutePath,
    compileFiles,
    files: [...compileFiles, ...unusedFiles],
    sourceJar: {
      bytes: jarBytes.byteLength,
      sha256: graphicsSourceJar.sha256,
      url: graphicsSourceJar.url,
    },
    unusedFiles,
  };
};

const prepareGlueArtifacts = async (
  scratch: string,
  jarExecutable: string
): Promise<readonly GlueInput[]> => {
  const inputs = await Promise.all(
    pinnedGlueArtifacts.map(async (pin): Promise<GlueInput> => {
      const bytes = await downloadPinnedBytes(
        pin.url,
        pin.sha256,
        pin.artifact
      );
      const artifactPath = path.join(scratch, "downloads", pin.fileName);
      await writeDownload(artifactPath, bytes);

      if (pin.kind === "jar") {
        return {
          ...pin,
          bytes: bytes.byteLength,
          classpathEntry: artifactPath,
        };
      }

      const extractionDirectory = path.join(scratch, "glue", pin.id);
      await mkdir(extractionDirectory, { recursive: true });
      await runProcess(jarExecutable, ["xf", artifactPath], {
        cwd: extractionDirectory,
      });
      const classesPath = path.join(extractionDirectory, "classes.jar");
      const classesBytes = await readFile(classesPath);
      return {
        ...pin,
        bytes: bytes.byteLength,
        classpathEntry: classesPath,
        extractedClassesJar: {
          bytes: classesBytes.byteLength,
          sha256: sha256Hex(classesBytes),
        },
      };
    })
  );

  return inputs;
};

const findExecutable = async (name: string): Promise<string> => {
  const pathEnvironment = process.env.PATH;

  if (pathEnvironment === undefined || pathEnvironment.length === 0) {
    throw new Error(`cannot locate ${name}: PATH is empty`);
  }

  const candidates = pathEnvironment
    .split(path.delimiter)
    .filter((directory) => directory.length > 0)
    .map((directory) => path.join(directory, name));
  const resolvedCandidates = await Promise.all(
    candidates.map(async (candidate): Promise<string | null> => {
      try {
        await access(candidate, constants.X_OK);
        return await realpath(candidate);
      } catch {
        return null;
      }
    })
  );
  const executable = resolvedCandidates.find(
    (candidate): candidate is string => candidate !== null
  );

  if (executable === undefined) {
    throw new Error(`cannot locate ${name} on PATH; run intake inside devenv`);
  }

  return executable;
};

const readToolFile = async (
  filePath: string,
  fileName: string,
  label: string
): Promise<ShapeTools["plugin"]> => {
  try {
    const bytes = await readFile(filePath);
    return {
      bytes: bytes.byteLength,
      fileName,
      path: filePath,
      sha256: sha256Hex(bytes),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `${label} is unavailable at the Kotlin distribution location derived from kotlinc: ${message}`,
      { cause: error }
    );
  }
};

const locateShapeTools = async (): Promise<ShapeTools> => {
  const kotlinExecutable = await findExecutable("kotlinc");
  const javaExecutable = await findExecutable("java");
  const jarExecutable = await findExecutable("jar");
  const kotlinHome = path.dirname(path.dirname(kotlinExecutable));
  const pluginPath = path.join(
    kotlinHome,
    "lib",
    "compose-compiler-plugin.jar"
  );
  const stdlibPath = path.join(kotlinHome, "lib", "kotlin-stdlib.jar");
  const plugin = await readToolFile(
    pluginPath,
    "compose-compiler-plugin.jar",
    "Compose compiler plugin"
  );
  const stdlib = await readToolFile(
    stdlibPath,
    "kotlin-stdlib.jar",
    "Kotlin standard library"
  );
  const kotlinVersionOutput = await runProcess(kotlinExecutable, ["-version"]);
  const javaVersionOutput = await runProcess(javaExecutable, ["-version"]);
  const jarVersionOutput = await runProcess(jarExecutable, ["--version"]);

  return {
    jarExecutable,
    jarVersion: outputText(jarVersionOutput),
    javaExecutable,
    javaVersion: outputText(javaVersionOutput),
    kotlinExecutable,
    kotlinVersion: outputText(kotlinVersionOutput),
    plugin,
    stdlib,
  };
};

const listBody = (content: string, propertyName: string): string => {
  const declaration = `public val ${propertyName}: List<RoundedPolygon> =`;
  const declarationIndex = content.indexOf(declaration);

  if (declarationIndex === -1) {
    throw new Error(`LoadingIndicator.kt is missing ${propertyName}`);
  }

  const listStart = content.indexOf("listOf(", declarationIndex);

  if (listStart === -1) {
    throw new Error(`LoadingIndicator.kt ${propertyName} has no listOf body`);
  }

  let depth = 0;

  for (let index = listStart; index < content.length; index += 1) {
    const character = content[index];

    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;

      if (depth === 0) {
        return content.slice(listStart + "listOf(".length, index);
      }
    }
  }

  throw new Error(
    `LoadingIndicator.kt ${propertyName} listOf body is unclosed`
  );
};

const materialShapeNames = (listContent: string): readonly string[] => {
  const names: string[] = [];

  for (const match of listContent.matchAll(materialShapeReferencePattern)) {
    const { shapeName } = match.groups ?? {};

    if (shapeName !== undefined) {
      names.push(shapeName);
    }
  }

  return names;
};

const inspectLoadingIndicator = (
  files: readonly ComposeInputFile[]
): LoadingIndicatorCoverage => {
  const loadingIndicator = files.find((file) => file.role === "morph-coverage");

  if (loadingIndicator === undefined) {
    throw new Error("pinned LoadingIndicator.kt input is missing");
  }

  const { content } = loadingIndicator;
  const indeterminateShapeNames = materialShapeNames(
    listBody(content, "IndeterminateIndicatorPolygons")
  );
  const determinateShapeNames = materialShapeNames(
    listBody(content, "DeterminateIndicatorPolygons")
  );

  if (
    !sameStrings(indeterminateShapeNames, expectedIndeterminateShapeNames) ||
    !sameStrings(determinateShapeNames, expectedDeterminateShapeNames)
  ) {
    throw new Error(
      `pinned LoadingIndicator.kt shape sequence coverage differs: indeterminate=${indeterminateShapeNames.join(",")}; determinate=${determinateShapeNames.join(",")}`
    );
  }

  const requiredFragments = [
    "MaterialShapes.Circle.transformed(Matrix().apply { rotateZ(360f / 20) })",
    "add(Morph(polygons[i].normalized(), polygons[i + 1].normalized()))",
    "add(Morph(polygons[i].normalized(), polygons[0].normalized()))",
    "morphSequence(polygons = indicatorPolygons, circularSequence = false)",
    "morphSequence(polygons = indicatorPolygons, circularSequence = true)",
  ];

  for (const fragment of requiredFragments) {
    if (!content.includes(fragment)) {
      throw new Error(
        `pinned LoadingIndicator.kt does not contain required morph construction fragment: ${fragment}`
      );
    }
  }

  return { determinateShapeNames, indeterminateShapeNames };
};

const numberField = (
  record: Record<string, unknown>,
  name: string,
  label: string
): number => {
  const value = record[name];

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${label} field ${name} is not a finite number`);
  }

  return value;
};

const parseRunnerCounts = (stdout: string): RunnerCounts => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(stdout.trim());
  } catch {
    throw new Error(`shape vector runner did not emit JSON counts: ${stdout}`);
  }

  if (!isRecord(parsed)) {
    throw new Error("shape vector runner counts are not a JSON object");
  }

  const counts: RunnerCounts = {
    morphPairs: numberField(parsed, "morphPairs", "runner counts"),
    morphSampleCubics: numberField(
      parsed,
      "morphSampleCubics",
      "runner counts"
    ),
    morphSamples: numberField(parsed, "morphSamples", "runner counts"),
    morphSequences: numberField(parsed, "morphSequences", "runner counts"),
    progressSamplesPerMorph: numberField(
      parsed,
      "progressSamplesPerMorph",
      "runner counts"
    ),
    shapeCubics: numberField(parsed, "shapeCubics", "runner counts"),
    shapes: numberField(parsed, "shapes", "runner counts"),
  };

  if (
    counts.shapes !== 35 ||
    counts.morphSequences !== 2 ||
    counts.morphPairs !== 8 ||
    counts.progressSamplesPerMorph !== progressSamples.length ||
    counts.morphSamples !== counts.morphPairs * progressSamples.length
  ) {
    throw new Error(
      `shape vector coverage count mismatch: ${JSON.stringify(counts)}`
    );
  }

  return counts;
};

const validateVectorDocument = (
  content: string,
  artifactPath: string,
  arrayName: "sequences" | "shapes"
): void => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(
      `${artifactPath} generated by the Kotlin runner is invalid JSON`
    );
  }

  if (!isRecord(parsed) || !Array.isArray(parsed[arrayName])) {
    throw new Error(
      `${artifactPath} generated by the Kotlin runner has no ${arrayName} array`
    );
  }

  if (
    parsed.formatVersion !== 1 ||
    parsed.numberSerialization !== numberSerialization
  ) {
    throw new Error(
      `${artifactPath} generated by the Kotlin runner has unexpected schema metadata`
    );
  }

  if (arrayName === "sequences") {
    if (!Array.isArray(parsed.progressSamples)) {
      throw new TypeError(
        "morphs.json generated by the Kotlin runner has no progressSamples array"
      );
    }

    const actualSamples = parsed.progressSamples;

    if (!sameStrings(actualSamples.map(String), progressSamples.map(String))) {
      throw new Error(
        "morphs.json generated by the Kotlin runner has unexpected progress samples"
      );
    }
  }
};

const compileAndRun = async (
  scratch: string,
  tools: ShapeTools,
  composeFiles: readonly ComposeInputFile[],
  graphics: GraphicsInputs,
  glue: readonly GlueInput[],
  runnerPath: string
): Promise<{
  readonly counts: RunnerCounts;
  readonly compilerOutput: string;
  readonly morphsJson: string;
  readonly shapesJson: string;
}> => {
  const classesDirectory = path.join(scratch, "classes");
  const vectorDirectory = path.join(scratch, "vector-output");
  await mkdir(classesDirectory, { recursive: true });
  await mkdir(vectorDirectory, { recursive: true });

  const compileClasspath = glue
    .map((artifact) => artifact.classpathEntry)
    .join(path.delimiter);
  const composeCompileFiles = composeFiles
    .filter((file) => file.role === "compiled")
    .map((file) => file.absolutePath);
  const compileArguments = [
    "-jvm-target",
    "11",
    "-Xmulti-platform",
    `-Xcommon-sources=${graphics.commonFormatPath}`,
    `-Xplugin=${tools.plugin.path}`,
    "-classpath",
    compileClasspath,
    "-d",
    classesDirectory,
    ...graphics.compileFiles.map((file) => file.absolutePath),
    ...composeCompileFiles,
    runnerPath,
  ];
  let compilerOutput: ProcessOutput;

  try {
    compilerOutput = await runProcess(tools.kotlinExecutable, compileArguments);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `pinned Kotlin shape compilation failed; no substitute math was used\n${message}`,
      { cause: error }
    );
  }

  const runtimeClasspath = [
    classesDirectory,
    ...glue.map((artifact) => artifact.classpathEntry),
    tools.stdlib.path,
  ].join(path.delimiter);
  let runnerOutput: ProcessOutput;

  try {
    runnerOutput = await runProcess(tools.javaExecutable, [
      "-cp",
      runtimeClasspath,
      mainClassName,
      vectorDirectory,
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `pinned Kotlin shape runner failed; no substitute math was used\n${message}`,
      { cause: error }
    );
  }

  if (runnerOutput.stderr.trim().length > 0) {
    throw new Error(
      `shape vector runner wrote unexpected stderr:\n${runnerOutput.stderr}`
    );
  }

  const counts = parseRunnerCounts(runnerOutput.stdout);
  const shapesJson = await readFile(
    path.join(vectorDirectory, "shapes.json"),
    "utf-8"
  );
  const morphsJson = await readFile(
    path.join(vectorDirectory, "morphs.json"),
    "utf-8"
  );
  validateVectorDocument(shapesJson, "shapes.json", "shapes");
  validateVectorDocument(morphsJson, "morphs.json", "sequences");

  return {
    compilerOutput: outputText(compilerOutput),
    counts,
    morphsJson,
    shapesJson,
  };
};

const composeInputProvenance = (
  files: readonly ComposeInputFile[]
): readonly Record<string, unknown>[] =>
  files.map((file) => ({
    bytes: file.bytes,
    path: file.path,
    role: file.role,
    sha256: file.sha256,
    url: file.url,
  }));

const graphicsInputProvenance = (
  files: readonly GraphicsInputFile[]
): readonly Record<string, unknown>[] =>
  files.map((file) => ({
    bytes: file.bytes,
    path: file.path,
    role: file.role,
    sha256: file.sha256,
  }));

const glueInputProvenance = (
  artifacts: readonly GlueInput[]
): readonly Record<string, unknown>[] =>
  artifacts.map((artifact) => {
    const base: Record<string, unknown> = {
      artifact: artifact.artifact,
      bytes: artifact.bytes,
      kind: artifact.kind,
      sha256: artifact.sha256,
      url: artifact.url,
    };

    if (artifact.extractedClassesJar !== undefined) {
      base.extractedClassesJar = artifact.extractedClassesJar;
    }

    return base;
  });

const buildArtifacts = (
  shapesJson: string,
  morphsJson: string,
  runnerCounts: RunnerCounts,
  compilerOutput: string,
  coverage: LoadingIndicatorCoverage,
  composeFiles: readonly ComposeInputFile[],
  graphics: GraphicsInputs,
  glue: readonly GlueInput[],
  tools: ShapeTools,
  runnerBytes: Buffer
): ShapeVectorGeneration => {
  const composeCompiledCount = composeFiles.filter(
    (file) => file.role === "compiled"
  ).length;
  const composeCoverageCount = composeFiles.filter(
    (file) => file.role === "morph-coverage"
  ).length;
  const counts: ShapeVectorCounts = {
    composeCompiledSourceFiles: composeCompiledCount,
    composeCoverageSourceFiles: composeCoverageCount,
    glueArtifacts: glue.length,
    graphicsSourceFiles: graphics.compileFiles.length,
    morphPairs: runnerCounts.morphPairs,
    morphSampleCubics: runnerCounts.morphSampleCubics,
    morphSamples: runnerCounts.morphSamples,
    morphSequences: runnerCounts.morphSequences,
    progressSamplesPerMorph: runnerCounts.progressSamplesPerMorph,
    shapeCubics: runnerCounts.shapeCubics,
    shapes: runnerCounts.shapes,
    upstreamSourceFiles:
      composeCompiledCount +
      composeCoverageCount +
      graphics.compileFiles.length,
    verifiedPinnedDownloads: pinnedComposeFiles.length + 1 + glue.length,
  };
  const compileSourceOrder = [
    ...graphics.compileFiles.map((file) => file.path),
    ...composeFiles
      .filter((file) => file.role === "compiled")
      .map((file) => file.path),
    "tools/intake/ShapeVectorRunner.kt",
  ];
  const provenance = {
    compilation: {
      arguments: [
        "-jvm-target",
        "11",
        "-Xmulti-platform",
        "-Xcommon-sources=<extracted graphics-shapes commonMain Format.kt>",
        "-Xplugin=<kotlin-distribution>/lib/compose-compiler-plugin.jar",
        "-classpath",
        "<verified platform glue classpath>",
        "-d",
        "<temporary classes directory>",
        "<13 extracted graphics-shapes source files>",
        "<3 pinned Compose Material3 source files>",
        "tools/intake/ShapeVectorRunner.kt",
      ],
      commonFormatUse:
        "Format.kt is both a normal input and the -Xcommon-sources entry so the expect declaration is visible to the JVM actual declaration",
      compilerOutput,
      jvmTarget: "11",
      mainClass: mainClassName,
      runtimeArguments: [
        "-cp",
        "<temporary classes directory plus verified platform glue classpath plus Kotlin stdlib>",
        mainClassName,
        "<temporary vector output directory>",
      ],
      sourceOrder: compileSourceOrder,
    },
    formatVersion: 1,
    inputs: {
      composeMaterial3: {
        commit: pinnedAndroidxCommit,
        files: composeInputProvenance(composeFiles),
        repository: "https://github.com/androidx/androidx.git",
      },
      graphicsShapes: {
        artifact: graphicsSourceJar.artifact,
        compiledSources: graphicsInputProvenance(graphics.compileFiles),
        sourceJar: graphics.sourceJar,
        unusedSources: graphicsInputProvenance(graphics.unusedFiles),
      },
      platformGlue: glueInputProvenance(glue),
      runner: {
        bytes: runnerBytes.byteLength,
        path: "tools/intake/ShapeVectorRunner.kt",
        sha256: sha256Hex(runnerBytes),
      },
    },
    morphCoverage: {
      determinateShapeNames: coverage.determinateShapeNames,
      indeterminateShapeNames: coverage.indeterminateShapeNames,
      normalization:
        "every Morph is constructed as Morph(start.normalized(), end.normalized()) exactly as the pinned LoadingIndicator.kt morphSequence does",
    },
    tools: {
      java: { versionOutput: tools.javaVersion },
      jar: { versionOutput: tools.jarVersion },
      kotlin: {
        composeCompilerPlugin: {
          bytes: tools.plugin.bytes,
          fileName: tools.plugin.fileName,
          sha256: tools.plugin.sha256,
        },
        distributionDiscovery:
          "kotlinc is resolved from PATH; the plugin and stdlib are read from ../lib relative to that resolved binary",
        stdlib: {
          bytes: tools.stdlib.bytes,
          fileName: tools.stdlib.fileName,
          sha256: tools.stdlib.sha256,
        },
        versionOutput: tools.kotlinVersion,
      },
    },
  };
  const index = {
    artifacts: shapeArtifactNames,
    counts,
    formatVersion: 1,
    inputs: {
      composeMaterial3Commit: pinnedAndroidxCommit,
      graphicsShapes: graphicsSourceJar.artifact,
      loadingIndicatorSha256: composeFiles.find(
        (file) => file.role === "morph-coverage"
      )?.sha256,
      materialShapesSha256: composeFiles.find((file) =>
        file.path.endsWith("/MaterialShapes.kt")
      )?.sha256,
    },
    morphCoverage: {
      determinateShapeNames: coverage.determinateShapeNames,
      indeterminateShapeNames: coverage.indeterminateShapeNames,
      sequences: ["indeterminate", "determinate"],
    },
    numberSerialization,
    progressSamples,
    schema: "reference/shapes/schema.md",
  };
  const artifacts: IntakeArtifact[] = [
    { content: stableJson(index), path: "index.json" },
    { content: morphsJson, path: "morphs.json" },
    { content: stableJson(provenance), path: "provenance.json" },
    { content: shapesJson, path: "shapes.json" },
  ];

  return { artifacts, counts };
};

const runnerPath = (): string =>
  path.join(import.meta.dirname, "ShapeVectorRunner.kt");

export const generateShapeVectorArtifacts =
  async (): Promise<ShapeVectorGeneration> => {
    const scratch = await mkdtemp(path.join(os.tmpdir(), "ui-m3e-shapes-"));

    try {
      const tools = await locateShapeTools();
      const composeFiles = await downloadComposeFiles(scratch);
      const coverage = inspectLoadingIndicator(composeFiles);
      const graphics = await prepareGraphicsSources(
        scratch,
        tools.jarExecutable
      );
      const glue = await prepareGlueArtifacts(scratch, tools.jarExecutable);
      const runner = runnerPath();
      const runnerBytes = await readFile(runner);
      const result = await compileAndRun(
        scratch,
        tools,
        composeFiles,
        graphics,
        glue,
        runner
      );

      return buildArtifacts(
        result.shapesJson,
        result.morphsJson,
        result.counts,
        result.compilerOutput,
        coverage,
        composeFiles,
        graphics,
        glue,
        tools,
        runnerBytes
      );
    } finally {
      await rm(scratch, { force: true, recursive: true });
    }
  };

const shapesDirectory = (referenceRoot: string): string =>
  path.join(referenceRoot, "shapes", "generated");

export const writeShapeVectorArtifacts = async (
  referenceRoot: string,
  artifacts: readonly IntakeArtifact[]
): Promise<void> => {
  await writeArtifactDirectory(shapesDirectory(referenceRoot), artifacts);
};

export const checkShapeVectorArtifacts = async (
  referenceRoot: string
): Promise<ShapeVectorCheckResult> => {
  const generation = await generateShapeVectorArtifacts();
  const mismatches = await compareArtifactDirectory({
    artifacts: generation.artifacts,
    outputDirectory: shapesDirectory(referenceRoot),
    unexpectedEntryLabel: "reference/shapes",
  });

  return { generation, mismatches };
};
