#!/usr/bin/env node
/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { parseArgs } from "node:util";

import { writeSymbolAssets } from "./build.js";

const usage = `Usage: ui-m3e-symbols [--root PATH] [--source PATH...] [--manual NAME...] [--out-dir PATH]

Scans source files for literal Material Symbols and writes a stylesheet and font subset.
Paths are relative to --root, which defaults to the current directory.
Repeat --source for each file or directory and --manual for each runtime name.`;

const run = async (): Promise<void> => {
  const { values } = parseArgs({
    options: {
      root: { type: "string" },
      source: { type: "string", multiple: true },
      manual: { type: "string", multiple: true },
      "out-dir": { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (values.help === true) {
    process.stdout.write(`${usage}\n`);
    return;
  }

  await writeSymbolAssets({
    root: values.root,
    sources: values.source,
    manual: values.manual,
    outDir: values["out-dir"],
  });
};

try {
  await run();
} catch (error: unknown) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`
  );
  process.exitCode = 1;
}
