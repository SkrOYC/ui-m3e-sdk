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

/* oxlint-disable no-await-in-loop, promise/avoid-new */

import { createServer } from "node:http";
import type { ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import { renderLoadingIndicator } from "../../../packages/web/src/loading-indicator/server.js";
import { renderNavigation } from "../../../packages/web/src/navigation/server.js";

test("an explicit false secondary attribute keeps primary spacing before and after activation", async ({
  page,
}) => {
  await page.setViewportSize({ height: 560, width: 600 });
  await page.route("**/cases/navigation/web?scenario=medium", async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace(
      'label="Search" value="search"',
      'label="Search" secondary="false" value="search"'
    );
    await route.fulfill({ response, body });
  });
  await page.route("**/cases/navigation/client.ts", async (route) => {
    await route.abort();
  });
  await page.goto("/cases/navigation/web?scenario=medium");

  const nav = page.getByRole("navigation", { name: "Primary destinations" });
  const first = nav.getByRole("button", { name: "Home" });
  const last = nav.getByRole("button", { name: "Saved" });
  const search = nav.getByRole("button", { name: "Search, 3 new results" });
  await expect(
    nav.locator('ui-m3e-navigation-item[value="search"]')
  ).toHaveAttribute("secondary", "false");
  const original = await search.elementHandle();
  expect(original).not.toBeNull();
  const verifySpacing = async () => {
    await expect(search).toBeVisible();
    await expect(nav.getByRole("button", { name: "Favorites" })).toHaveCount(0);
    for (const width of [600, 839]) {
      await page.setViewportSize({ height: 560, width });
      const firstBounds = await first.boundingBox();
      const lastBounds = await last.boundingBox();
      expect(firstBounds).not.toBeNull();
      expect(lastBounds).not.toBeNull();
      if (firstBounds === null || lastBounds === null) {
        throw new Error("Missing primary destination bounds.");
      }
      expect(firstBounds.x).toBeCloseTo(width * 0.2, 0);
      expect(width - lastBounds.x - lastBounds.width).toBeCloseTo(
        width * 0.2,
        0
      );
    }
  };
  await verifySpacing();
  await page.unroute("**/cases/navigation/client.ts");
  await page.addScriptTag({
    type: "module",
    url: "/cases/navigation/client.ts?activate",
  });
  await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  expect(await original?.evaluate((element) => element.isConnected)).toBe(true);
  await verifySpacing();
  await search.press("Enter");
  await expect(search).toHaveAttribute("aria-current", "page");
});

test("bare navigation fills native destinations and keeps prepared nodes", async ({
  page,
}) => {
  await page.goto("/cases/navigation/web");
  await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const area = document.createElement("div");
    area.innerHTML =
      '<ui-m3e-navigation aria-label="Bare destinations"><ui-m3e-navigation-item value="first" label="First" icon="home"><b>First</b></ui-m3e-navigation-item><ui-m3e-navigation-item value="second" label="Second" icon="search">Second</ui-m3e-navigation-item></ui-m3e-navigation>';
    area.id = "bare-navigation";
    document.body.append(area);
  });
  const nav = page.getByRole("navigation", { name: "Bare destinations" });
  const first = nav.getByRole("button", { name: "First" });
  const second = nav.getByRole("button", { name: "Second" });
  await expect(first).toHaveAttribute("aria-current", "page");
  await expect(
    first.locator('[data-ui-m3e="navigation-indicator"]')
  ).toHaveCount(1);
  await expect(
    first.locator('[data-ui-m3e="navigation-icon"]')
  ).toHaveAttribute("data-ui-m3e-symbol", "home");
  await second.click();
  await expect(second).toHaveAttribute("aria-current", "page");
  const result = await page.evaluate(async () => {
    const { agent } = window.navigationFixture;
    const entry = agent
      .snapshot()
      .find((item) => item.label === "Bare destinations");
    if (entry === undefined || !entry.actions.includes("setValue")) {
      throw new Error("Bare navigation is missing its agent action.");
    }
    return await agent.act({
      steps: [{ ref: entry.ref, action: "setValue", args: ["first"] }],
    });
  });
  expect(result.ok).toBe(true);
  await expect(first).toHaveAttribute("aria-current", "page");
  await second.click();
  await page.evaluate(() => {
    const host = document.querySelector("#bare-navigation > ui-m3e-navigation");
    if (host === null) {
      throw new Error("Missing bare navigation.");
    }
    const parent = host.parentElement;
    host.remove();
    parent?.append(host);
  });
  await expect(second).toHaveAttribute("aria-current", "page");
  await expect(nav.locator('[data-ui-m3e="navigation-indicator"]')).toHaveCount(
    2
  );
  expect(await page.evaluate(() => window.navigationFixture.keepsNodes())).toBe(
    true
  );
});

test("an initially empty navigation adopts a later destination", async ({
  page,
}) => {
  await page.goto("/cases/navigation/web");
  await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const host = document.createElement("ui-m3e-navigation");
    host.setAttribute("aria-label", "Late destinations");
    document.body.append(host);
    const item = document.createElement("ui-m3e-navigation-item");
    item.setAttribute("label", "Late");
    item.setAttribute("value", "late");
    item.setAttribute("icon", "home");
    item.textContent = "Late";
    host.append(item);
  });
  const nav = page.getByRole("navigation", { name: "Late destinations" });
  const button = nav.getByRole("button", { name: "Late" });
  await expect(button).not.toHaveAttribute("aria-current", "page");
  await button.click();
  await expect(button).toHaveAttribute("aria-current", "page");
  await expect(nav.locator('[data-ui-m3e="navigation-indicator"]')).toHaveCount(
    1
  );
});

test("streamed prepared navigation and loading retain their original parts", async ({
  baseURL,
  page,
}) => {
  const fixture = new URL(baseURL ?? "");
  expect(fixture.protocol).toBe("http:");
  expect(fixture.hostname).toBe("127.0.0.1");
  let response: ServerResponse | undefined;
  const navigationEntry = fileURLToPath(
    new URL("../../../packages/web/src/navigation/index.ts", import.meta.url)
  );
  const loadingEntry = fileURLToPath(
    new URL(
      "../../../packages/web/src/loading-indicator/index.ts",
      import.meta.url
    )
  );
  const server = createServer((_request, reply) => {
    response = reply;
    reply.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    reply.write(
      `<html><head><script>Promise.all([import("${fixture.origin}/@fs${navigationEntry}"), import("${fixture.origin}/@fs${loadingEntry}")]).then(() => window.registered = true).catch(error => window.registrationError = String(error))</script></head><body><!--${" ".repeat(4096)}-->`
    );
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new TypeError("Missing stream address");
    }
    await page.goto(`http://127.0.0.1:${address.port}`, {
      waitUntil: "commit",
    });
    await page.waitForFunction(
      () =>
        Reflect.get(window, "registered") === true ||
        Reflect.get(window, "registrationError") !== undefined,
      undefined,
      { polling: 100 }
    );
    expect(
      await page.evaluate(() => {
        const error: unknown = Reflect.get(window, "registrationError");
        return typeof error === "string" ? error : null;
      })
    ).toBeNull();
    const navigation = renderNavigation({
      label: "Streamed navigation",
      destinations: [
        { label: "Home", value: "home", icon: "home" },
        { label: "Search", value: "search", icon: "search" },
      ],
    });
    const loading = renderLoadingIndicator({
      label: "Streamed progress",
      value: 0.42,
    });
    for (const markup of [navigation, loading]) {
      const boundary = markup.indexOf(">");
      response?.write(
        `${markup.slice(0, boundary + 1)}<!--${" ".repeat(4096)}-->`
      );
      await page.waitForTimeout(100);
      response?.write(markup.slice(boundary + 1));
    }
    response?.end(
      '<ui-m3e-navigation aria-label="Streamed bare navigation"><ui-m3e-navigation-item label="Later" value="later" icon="home">Later</ui-m3e-navigation-item></ui-m3e-navigation><ui-m3e-loading-indicator label="Streamed bare progress"></ui-m3e-loading-indicator><script>document.querySelector("ui-m3e-navigation").value = "search"; document.querySelector("ui-m3e-loading-indicator").value = 0.75; window.originalParts = [...document.querySelectorAll("nav, ui-m3e-navigation-item button, ui-m3e-loading-indicator-shape")]</script></body></html>'
    );
    await page.waitForLoadState("load");
    await expect(
      page
        .getByRole("navigation", { name: "Streamed navigation" })
        .getByRole("button", { name: "Search" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("progressbar", { name: "Streamed progress" })
    ).toHaveAttribute("aria-valuenow", "0.75");
    await expect(
      page
        .getByRole("progressbar", { name: "Streamed progress" })
        .locator('[data-ui-m3e="loading-indicator-shape"]')
    ).toHaveCount(1);
    await expect(
      page
        .getByRole("navigation", { name: "Streamed bare navigation" })
        .getByRole("button", { name: "Later" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page
        .getByRole("progressbar", { name: "Streamed bare progress" })
        .locator('[data-ui-m3e="loading-indicator-shape"]')
    ).toHaveCount(1);
    expect(
      await page.evaluate(() => {
        const original: unknown = Reflect.get(window, "originalParts");
        const current = [
          ...document.querySelectorAll(
            "ui-m3e-navigation:first-of-type nav, ui-m3e-navigation:first-of-type ui-m3e-navigation-item button, ui-m3e-loading-indicator:first-of-type ui-m3e-loading-indicator-shape"
          ),
        ];
        return (
          Array.isArray(original) &&
          original.length === 4 &&
          original.every((node, index) => node === current[index])
        );
      })
    ).toBe(true);
  } finally {
    response?.end();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error === undefined) {
          resolve();
        } else {
          reject(error);
        }
      });
    });
  }
});
