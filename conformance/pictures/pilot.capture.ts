import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

import { test } from "@playwright/test";

import {
  baselineDirectory,
  capturePilotPicture,
  pictureCases,
} from "./pilot-pictures.js";

if (process.env.CI !== undefined) {
  throw new Error("Pilot pictures are captured locally in devenv.");
}

for (const { name, region } of pictureCases) {
  test(`capture Svelte ${name}`, async ({ page }, testInfo) => {
    const directory = baselineDirectory(testInfo.project.name);
    const picture = await capturePilotPicture(page, "svelte", region);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL(`${name}.png`, directory), picture, { flag: "wx" });
  });
}
