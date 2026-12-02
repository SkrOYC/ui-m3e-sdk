import { writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { PNG } from "pngjs";

import { frameworks } from "../fixtures/shared.js";
import { assertMatchesPicture } from "../pictures/compare.js";
import {
  baselineDirectory,
  capturePilotPicture,
  pictureCases,
} from "../pictures/pilot-pictures.js";

for (const { name, region } of pictureCases) {
  for (const framework of frameworks) {
    test(`${framework} ${name} matches the Svelte picture`, async ({
      page,
    }, testInfo) => {
      const baseline = new URL(
        `${name}.png`,
        baselineDirectory(testInfo.project.name)
      );
      const actual = await capturePilotPicture(page, framework, region);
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

test("a missing picture baseline fails the comparison", async () => {
  const picture = PNG.sync.write(new PNG({ width: 2, height: 2, fill: true }));
  const baseline = test.info().outputPath("missing.png");
  await expect(assertMatchesPicture(picture, baseline)).rejects.toThrow(
    "Missing picture baseline"
  );
});

test("one changed color or alpha channel at an edge fails the comparison", async () => {
  const picture = new PNG({ width: 2, height: 2, fill: true });
  const baseline = test.info().outputPath("known-pixels.png");
  await writeFile(baseline, PNG.sync.write(picture));
  await expect(
    assertMatchesPicture(PNG.sync.write(picture), baseline)
  ).resolves.toBeUndefined();

  picture.data[0] = 1;
  await expect(
    assertMatchesPicture(PNG.sync.write(picture), baseline)
  ).rejects.toThrow(/1 changed RGBA pixels.*\(0, 0\)/u);
  picture.data[0] = 0;
  picture.data[15] = 1;
  await expect(
    assertMatchesPicture(PNG.sync.write(picture), baseline)
  ).rejects.toThrow(/1 changed RGBA pixels.*\(1, 1\)/u);
});
