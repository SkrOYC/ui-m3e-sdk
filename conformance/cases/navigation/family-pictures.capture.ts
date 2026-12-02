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
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

import { test } from "@playwright/test";

import { baselineDirectory, capturePicture, pictureCases } from "./pictures.js";

if (process.env.CI !== undefined) {
  throw new Error("Family pictures are captured locally in devenv.");
}

const families = ["navigation", "menu", "dialog", "loading-indicator"] as const;

for (const family of families) {
  for (const pictureCase of pictureCases[family]) {
    test(`capture Svelte ${family} ${pictureCase.name}`, async ({
      page,
    }, testInfo) => {
      const directory = baselineDirectory(family, testInfo.project.name);
      const picture = await capturePicture(page, "svelte", family, pictureCase);
      await mkdir(directory, { recursive: true });
      await writeFile(new URL(`${pictureCase.name}.png`, directory), picture, {
        flag: "wx",
      });
    });
  }
}
