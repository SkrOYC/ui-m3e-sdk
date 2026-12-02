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

import { test } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { assertMatchesPicture } from "../../pictures/compare.js";
import {
  captureFamilyPicture,
  familyPictures,
  pictureBaseline,
} from "./family-pictures.js";

for (const picture of familyPictures) {
  for (const framework of frameworks) {
    test(`${picture.family.name} ${framework} ${picture.name} matches the committed Svelte picture`, async ({
      page,
    }, testInfo) => {
      const baseline = pictureBaseline(picture, testInfo.project.name);
      const actual = await captureFamilyPicture(page, framework, picture);
      try {
        await assertMatchesPicture(actual, baseline);
      } catch (error: unknown) {
        await testInfo.attach("actual", {
          body: actual,
          contentType: "image/png",
        });
        throw error;
      }
    });
  }
}
