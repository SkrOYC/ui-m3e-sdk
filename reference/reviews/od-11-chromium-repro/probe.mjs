/* oxlint-disable typescript/no-unsafe-assignment, typescript/no-unsafe-call, typescript/no-unsafe-member-access -- Reference probe outside the Node tsconfig. */
import process from "node:process";

import { chromium } from "@playwright/test";

/** @type {Record<string, string>} */
const args = {};
for (const argument of process.argv.slice(2)) {
  const index = argument.indexOf("=");
  if (index === -1) {
    args[argument.replace(/^--/u, "")] = "true";
  } else {
    args[argument.slice(2, index)] = argument.slice(index + 1);
  }
}

const executablePath = args.browser ?? process.env.CHROME_PATH;
if (executablePath === undefined || executablePath === "") {
  throw new Error("Pass --browser=<path> or set CHROME_PATH.");
}

const iterations = Number(args.iterations ?? 20);
const timeout = Number(args.timeout ?? 4000);
const queryParts = [];
if (args.reset === "true") {
  queryParts.push("reset=1");
}
if (args.single === "true") {
  queryParts.push("single=1");
}
if (args.none === "true") {
  queryParts.push("none=1");
}
if (args.sync === "true") {
  queryParts.push("sync=1");
}
if (typeof args.query === "string") {
  queryParts.push(args.query);
}
const query = queryParts.join("&");

const pageUrl = new URL("index.html", import.meta.url).href;
const url = `${pageUrl}${query === "" ? "" : `?${query}`}`;

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  executablePath,
  headless: true,
});
const version = browser.version();

let crashes = 0;
let passes = 0;
let errors = 0;
const crashMessages = [];

/* oxlint-disable no-await-in-loop -- Each iteration is an isolated page load. */
for (let index = 0; index < iterations; index += 1) {
  const context = await browser.newContext({
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    viewport: { width: 280, height: 280 },
  });
  const page = await context.newPage();
  let crashed = false;
  page.on("crash", () => {
    crashed = true;
  });
  try {
    await page.goto(url, { timeout, waitUntil: "load" });
    await page.waitForFunction("window.__done === true", null, { timeout });
    if (crashed) {
      crashes += 1;
      crashMessages.push("crash event after load");
    } else {
      passes += 1;
    }
  } catch (error) {
    const [message = ""] = String(
      error instanceof Error ? error.message : error
    ).split("\n");
    if (crashed || /crash/iu.test(message)) {
      crashes += 1;
      crashMessages.push(message);
    } else {
      errors += 1;
    }
  }
  await context.close().catch(() => null);
}
/* oxlint-enable no-await-in-loop */

await browser.close();

process.stdout.write(
  `${JSON.stringify(
    {
      browserVersion: version,
      crashes,
      crashMessages: [...new Set(crashMessages)].slice(0, 3),
      errors,
      executablePath,
      iterations,
      passes,
      query,
    },
    null,
    2
  )}\n`
);
