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

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  createSymbolAssets,
  fontFile,
  stylesheetFile,
  symbolLayout,
} from "./assets.js";
import type { SymbolAssets } from "./assets.js";
import { scanSymbolNames } from "./scan.js";
import type { SymbolScanOptions } from "./scan.js";

export interface SymbolBuildOptions extends SymbolScanOptions {
  readonly outDir?: string;
}

export const buildSymbolAssets = async (
  options: SymbolScanOptions
): Promise<SymbolAssets> => {
  const names = await scanSymbolNames(options);
  const assets = await createSymbolAssets(names, fontFile);
  return {
    ...assets,
    stylesheet: assets.font
      ? `${symbolLayout}\n${assets.stylesheet}`
      : assets.stylesheet,
  };
};

export const writeSymbolAssets = async ({
  outDir = ".",
  ...options
}: SymbolBuildOptions = {}): Promise<void> => {
  const output = path.resolve(options.root ?? process.cwd(), outDir);
  const { font, stylesheet } = await buildSymbolAssets(options);
  await mkdir(output, { recursive: true });
  if (font) {
    await writeFile(path.resolve(output, fontFile), font);
  }
  await writeFile(path.resolve(output, stylesheetFile), stylesheet);
  if (!font) {
    await rm(path.resolve(output, fontFile), { force: true });
  }
};
