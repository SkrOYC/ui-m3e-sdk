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

import type { Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";

export const systemColor = async (
  page: Page,
  keyword: string
): Promise<string> =>
  await page.evaluate((value) => {
    const probe = document.createElement("span");
    probe.style.forcedColorAdjust = "none";
    probe.style.color = value;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, keyword);

const parseRgb = (value: string): readonly number[] => {
  const match = /^rgba?\((?<red>\d+),\s*(?<green>\d+),\s*(?<blue>\d+)/u.exec(
    value
  );
  if (match?.groups === undefined) {
    throw new TypeError(`Unparsed color: ${value}`);
  }
  return [
    Number(match.groups.red),
    Number(match.groups.green),
    Number(match.groups.blue),
  ];
};

const colorDistance = (
  pixel: readonly number[],
  expected: readonly number[]
): number =>
  Math.hypot(
    (pixel[0] ?? 0) - (expected[0] ?? 0),
    (pixel[1] ?? 0) - (expected[1] ?? 0),
    (pixel[2] ?? 0) - (expected[2] ?? 0)
  );

interface ContentPixels {
  readonly surfaceFraction: number;
  readonly glyphPixels: number;
}

export const contentPixels = async (
  content: Locator,
  surfaceColor: string,
  textColor: string
): Promise<ContentPixels> => {
  await content.scrollIntoViewIfNeeded();
  const image = PNG.sync.read(
    await content.screenshot({ animations: "disabled" })
  );
  const surface = parseRgb(surfaceColor);
  const text = parseRgb(textColor);
  let surfacePixels = 0;
  let glyphPixels = 0;
  let total = 0;
  for (let y = 2; y < image.height - 2; y += 1) {
    for (let x = 2; x < image.width - 2; x += 1) {
      const offset = (y * image.width + x) * 4;
      const pixel = [
        image.data[offset] ?? 0,
        image.data[offset + 1] ?? 0,
        image.data[offset + 2] ?? 0,
      ];
      if (colorDistance(pixel, surface) <= 32) {
        surfacePixels += 1;
      }
      if (colorDistance(pixel, text) <= 32) {
        glyphPixels += 1;
      }
      total += 1;
    }
  }
  return { surfaceFraction: surfacePixels / total, glyphPixels };
};
