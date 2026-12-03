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
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import driver from "@playwright/test/package.json" with { type: "json" };

import { captureContactSheet } from "./capture.ts";
import type { Sampling } from "./capture.ts";

const usage = `Usage
  pnpm review:motion --page URL --list
  pnpm review:motion --page URL [--video 1] --output SHEET.png
  pnpm review:motion --url URL --output SHEET.png
  pnpm review:motion --file RECORDING --output SHEET.png

Sampling options
  --fps N     Frames per second (default 4)
  --start S   First sample time in seconds (default 0)
  --end S     End of range in seconds (default clip duration)
  --help      Show usage
`;

interface Options {
  file?: string;
  list: boolean;
  output?: string;
  page?: string;
  url?: string;
  video?: string;
}

interface Source {
  location: string;
  page?: string;
  remote: boolean;
}

const numberOption = (name: string, value: string): number => {
  const number = Number(value);
  if (value.trim() === "" || !Number.isFinite(number) || number < 0) {
    throw new Error(`Enter a non-negative number for --${name}.`);
  }
  return number;
};

const httpUrl = (value: string): URL => {
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`Use an HTTP(S) URL for ${value}.`);
  }
  return url;
};

const officialPage = (value: string): URL => {
  const url = httpUrl(value);
  if (url.origin !== "https://m3.material.io") {
    throw new Error(
      "Use an official HTTPS page on m3.material.io with --page."
    );
  }
  return url;
};

const discover = async (
  page: Page,
  url: URL
): Promise<{ label: string; url: string }[]> => {
  const response = await page.goto(url.href, { waitUntil: "domcontentloaded" });
  if (response === null || !response.ok()) {
    throw new Error(
      `Could not load ${url.href} (HTTP ${response?.status() ?? "unknown"}).`
    );
  }
  officialPage(page.url());

  try {
    await page.locator("video[src], video source[src]").first().waitFor({
      state: "attached",
      timeout: 15_000,
    });
  } catch (error) {
    throw new Error(
      `No video source appeared on ${url.href}. Use --url with a direct clip.`,
      { cause: error }
    );
  }

  const videos = await page.locator("video").evaluateAll((elements) =>
    elements.flatMap((element) => {
      if (!(element instanceof HTMLVideoElement)) {
        return [];
      }
      const declared =
        element.querySelector("source[src]")?.getAttribute("src") ?? "";
      const location = [element.currentSrc, element.src, declared].find(
        (value) => value !== ""
      );
      if (location === undefined) {
        return [];
      }
      const resolved = new URL(location, element.baseURI);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
        return [];
      }
      return [
        { label: element.getAttribute("aria-label") ?? "", url: resolved.href },
      ];
    })
  );
  if (videos.length === 0) {
    throw new Error(
      `No HTTP(S) video sources found on ${url.href}. Use --url with a direct clip.`
    );
  }
  return videos;
};

const validateOptions = ({
  file,
  list,
  output,
  page,
  url,
  video,
}: Options): void => {
  const inputs = [file, page, url].filter((value) => value !== undefined);
  if (inputs.length !== 1 || inputs[0] === "") {
    throw new Error("Choose one input with --page, --url, or --file.");
  }
  if ((list || video !== undefined) && page === undefined) {
    throw new Error("Use --list and --video with --page.");
  }
  if (
    !list &&
    (output === undefined || path.extname(output).toLowerCase() !== ".png")
  ) {
    throw new Error("Choose a PNG path with --output.");
  }
  if (
    file !== undefined &&
    output !== undefined &&
    path.resolve(file) === path.resolve(output)
  ) {
    throw new Error("Choose a different path for the output sheet.");
  }
};

const selectSource = async (
  browser: Browser,
  { file, list, page, url, video }: Options
): Promise<Source | undefined> => {
  if (url !== undefined) {
    return { location: httpUrl(url).href, remote: true };
  }
  if (file !== undefined) {
    return { location: file, remote: false };
  }
  if (page === undefined) {
    throw new Error("Choose an input.");
  }
  const pageUrl = officialPage(page);
  const selection = numberOption("video", video ?? "1");
  if (!Number.isSafeInteger(selection) || selection < 1) {
    throw new Error("Choose a positive integer for --video.");
  }

  const discoveryPage = await browser.newPage();
  const sources = await discover(discoveryPage, pageUrl);
  await discoveryPage.close();
  if (list) {
    process.stdout.write(
      `${JSON.stringify(
        sources.map((source, index) => ({ video: index + 1, ...source })),
        null,
        2
      )}\n`
    );
    return undefined;
  }
  const selected = sources[selection - 1];
  if (selected === undefined) {
    throw new Error(
      `No video ${selection} on ${pageUrl.href}. Run with --list to see the available clips.`
    );
  }
  return { location: selected.url, page: pageUrl.href, remote: true };
};

const localContentType = (file: string): string => {
  switch (path.extname(file).toLowerCase()) {
    case ".mp4":
    case ".m4v": {
      return "video/mp4";
    }
    case ".webm": {
      return "video/webm";
    }
    default: {
      return "application/octet-stream";
    }
  }
};

const readRemote = async (
  page: Page,
  url: string
): Promise<{ body: Buffer; contentType: string }> => {
  const response = await page.request.get(url, { timeout: 30_000 });
  try {
    if (!response.ok()) {
      throw new Error(`Could not fetch ${url} (HTTP ${response.status()}).`);
    }
    return {
      body: await response.body(),
      contentType:
        response.headers()["content-type"] ?? "application/octet-stream",
    };
  } finally {
    await response.dispose();
  }
};

const writeSheet = async (
  browser: Browser,
  source: Source,
  output: string,
  sampling: Sampling
): Promise<void> => {
  const capturePage = await browser.newPage();
  const media = source.remote
    ? await readRemote(capturePage, source.location)
    : {
        body: await readFile(source.location),
        contentType: localContentType(source.location),
      };

  let sheet: Awaited<ReturnType<typeof captureContactSheet>>;
  try {
    sheet = await captureContactSheet(
      capturePage,
      { ...media, label: source.location },
      sampling
    );
  } catch (error) {
    const pageDetails = source.page === undefined ? "" : ` from ${source.page}`;
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not sample ${source.location} (${media.contentType})${pageDetails}. ${reason}`,
      { cause: error }
    );
  }

  const { image, ...metadata } = sheet;
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, Buffer.from(image, "base64"));
  process.stdout.write(
    `${JSON.stringify({ source: source.location, page: source.page, output, fps: sampling.fps, start: sampling.start, ...metadata }, null, 2)}\n`
  );
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({
    options: {
      end: { type: "string" },
      file: { type: "string" },
      fps: { type: "string", default: "4" },
      help: { type: "boolean", default: false },
      list: { type: "boolean", default: false },
      output: { type: "string" },
      page: { type: "string" },
      start: { type: "string", default: "0" },
      url: { type: "string" },
      video: { type: "string" },
    },
  });
  if (values.help || process.argv.length === 2) {
    process.stdout.write(usage);
    return;
  }
  validateOptions(values);

  const fps = numberOption("fps", values.fps);
  const start = numberOption("start", values.start);
  const end =
    values.end === undefined ? undefined : numberOption("end", values.end);
  if (fps <= 0 || fps > 120) {
    throw new Error(
      "Choose a sampling rate greater than 0 and at most 120 fps."
    );
  }
  if (end !== undefined && end < start) {
    throw new Error("Choose an --end at or after --start.");
  }
  if (process.env.PLAYWRIGHT_DRIVER_VERSION !== driver.version) {
    throw new Error(
      `Run review:motion in devenv with Playwright driver ${driver.version}.`
    );
  }

  const browser = await chromium.launch();
  try {
    const source = await selectSource(browser, values);
    if (source !== undefined && values.output !== undefined) {
      await writeSheet(browser, source, values.output, { end, fps, start });
    }
  } finally {
    await browser.close();
  }
};

try {
  await main();
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`
  );
  process.exitCode = 1;
}
