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

import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import process from "node:process";
import { buffer, text } from "node:stream/consumers";

import { PNG } from "pngjs";

import { checkMenuFallback, measureMenu } from "./checks.js";
import { startScriptBlockProxy } from "./script-block-proxy.js";

// Only the parent runs this function. The compact Menu receives no script.
const observe = async (
  key: string,
  direction: "ltr" | "rtl",
  drag: boolean,
  expectedViewport: { width: number; height: number },
  measure: typeof measureMenu,
  verify: typeof checkMenuFallback
) => {
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- Serialized into the parent.
  const nextFrame = async () => {
    // oxlint-disable-next-line promise/avoid-new
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  };
  const report = async (phase: string, data: unknown) => {
    const response = await fetch(`/${key}/${phase}`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error("Observation rejected");
    }
  };
  const prepare = async () => {
    const marker = document.querySelector("button");
    const frame = document.querySelector("iframe");
    const child = frame?.contentDocument;
    const fixture = child?.querySelector<HTMLElement>("[data-menu-fixture]");
    if (!frame || !child || !marker || !fixture) {
      throw new Error("Missing same-origin Menu fixture or viewport marker");
    }
    if (!drag) {
      const deadline = performance.now() + 20_000;
      while (
        !Object.hasOwn(fixture.dataset, "ready") &&
        performance.now() < deadline
      ) {
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
      }
    }
    const start = await measure(expectedViewport);
    if (
      child.defaultView?.innerWidth !== expectedViewport.width ||
      child.defaultView.innerHeight !== expectedViewport.height
    ) {
      throw new Error("Unexpected child viewport dimensions");
    }
    const popup = child.querySelector<HTMLElement>('[role="menu"]');
    if (
      !popup ||
      fixture.dataset.menuFixture !== key.split("-")[0] ||
      child.documentElement.dir !== direction ||
      start.scrollTop !== 0 ||
      Object.hasOwn(fixture.dataset, "ready") === drag ||
      (drag && child.scripts.length !== 0)
    ) {
      throw new Error("Unexpected initial Menu state");
    }
    return { frame, child, marker, start, popup };
  };
  try {
    const { frame, child, marker, start, popup } = await prepare();
    const items = [
      ...popup.querySelectorAll<HTMLElement>('[role^="menuitem"]'),
    ];
    const checkbox = popup.querySelector<HTMLElement>(
      '[role="menuitemcheckbox"]'
    );
    const last = items.at(-1);
    const labels = items.map((item) => item.textContent?.trim());
    if (
      !checkbox ||
      !last ||
      items.length !== 6 ||
      new Set(labels).size !== 6 ||
      !last.textContent?.includes("Grid") ||
      checkbox.getAttribute("aria-checked") !== "true"
    ) {
      throw new Error("Unexpected Menu actions");
    }
    const checked = () => checkbox.getAttribute("aria-checked");
    const rect = drag ? start.popup : checkbox.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height * (drag ? 0.9 : 0.5);
    const target = drag ? popup : checkbox;
    if (
      document.elementFromPoint(x, y) !== frame ||
      !target.contains(child.elementFromPoint(x, y))
    ) {
      throw new Error("Gesture origin missed the requested control");
    }
    const trusted = new Map<string, number>();
    for (const name of ["touchstart", "touchmove", "touchend", "click"]) {
      target.addEventListener(
        name,
        (event) => {
          if (event.isTrusted && !trusted.has(name)) {
            trusted.set(name, performance.now());
          }
        },
        { passive: true }
      );
    }
    await report("ready", {
      src: child.URL,
      ua: navigator.userAgent,
      innerWidth,
      innerHeight,
      devicePixelRatio,
      expectedViewport,
      start,
      labels,
      scripts: child.scripts.length,
      checked: checked(),
      x,
      y,
    });
    marker.setAttribute("aria-label", `${key} ready ${x} ${y}`);
    const visibleRow = (row: DOMRect, box: DOMRect) =>
      row.width > 0 &&
      row.height > 0 &&
      row.top >= Math.max(0, box.top - 1) &&
      row.bottom <= Math.min(expectedViewport.height, box.bottom + 1) &&
      row.left >= Math.max(0, box.left - 1) &&
      row.right <= Math.min(expectedViewport.width, box.right + 1) &&
      last.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const readInput = async () => {
      const deadline = performance.now() + 30_000;
      while (performance.now() < deadline) {
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
        const began = trusted.get("touchstart");
        if (began === undefined) {
          continue;
        }
        const moved = trusted.has("touchmove");
        const clicked = trusted.has("click");
        const ended = trusted.has("touchend");
        const row = last.getBoundingClientRect();
        const box = popup.getBoundingClientRect();
        const cx = row.left + row.width / 2;
        const cy = row.top + row.height / 2;
        const hit =
          document.elementFromPoint(cx, cy) === frame &&
          last.contains(child.elementFromPoint(cx, cy));
        const offset = popup.scrollTop;
        const maximum = popup.scrollHeight - popup.clientHeight;
        const elapsed = performance.now() - began;
        const reached =
          ended &&
          elapsed <= 3000 &&
          (drag
            ? moved &&
              offset > start.scrollTop &&
              offset >= maximum - 1 &&
              hit &&
              visibleRow(row, box)
            : clicked && checked() === "false");
        if (reached || elapsed > 3000) {
          return {
            elapsed,
            trusted: [...trusted.keys()],
            ended,
            moved,
            clicked,
            offset,
            maximum,
            hit,
            row,
            box,
            checked: checked(),
            reached,
          };
        }
      }
      throw new Error("No trusted touchstart on the measured target");
    };
    const input = await readInput();
    await report("input", input);
    if (!input.reached) {
      throw new Error("No timely trusted Menu gesture result");
    }
    const settle = async () => {
      const deadline = performance.now() + 3000;
      do {
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
        if (
          !popup
            .getAnimations({ subtree: true })
            .some(
              (effect) => effect.pending || effect.playState === "running"
            ) &&
          !popup.querySelector("[data-ui-m3e-menu-ripple]")
        ) {
          return;
        }
      } while (performance.now() < deadline);
      throw new Error("Menu animation did not settle");
    };
    await settle();
    marker.setAttribute("aria-label", `${key} observed`);
    // Preserve the native result before the shared visibility check scrolls individual rows.
    const capture = await fetch(`/${key}/after`);
    if (capture.status !== 204) {
      throw new Error("Missing post-gesture crop");
    }
    const result = drag
      ? await verify({
          start,
          direction,
          expectedViewport,
          requireNoAnchor: false,
        })
      : { failures: [] };
    if (result.failures.length) {
      throw new Error(result.failures.join(" "));
    }
    await report("passed", result);
    marker.setAttribute("aria-label", `${key} passed`);
  } catch (error) {
    await report("failed", String(error));
  }
};

const origin = "http://127.0.0.1:4183";
const upstream = new URL(process.env.WEBDRIVER_FIXTURE_URL ?? "");
if (upstream.hostname !== "127.0.0.1" || upstream.protocol !== "http:") {
  throw new Error("Expected a loopback fixture");
}
const blocked = await startScriptBlockProxy(upstream);
const route =
  /^\/(?<key>(?<adapter>svelte|react|web)-(?<direction>ltr|rtl)-(?<gesture>drag|tap))(?:\/(?<phase>before|after|ready|input|passed|failed))?$/u;
const captures = new Set<string>();
const passes = new Set<string>();
const pending = new Map<string, ServerResponse>();

const menuRequest = async (
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  match: Record<string, string>
) => {
  const { key, adapter, direction, gesture, phase } = match;
  const drag = gesture === "drag";
  const { width, height } = drag
    ? { width: 280, height: 280 }
    : { width: 360, height: 600 };
  if (!phase && request.method === "GET") {
    const src = `/cases/menu/${adapter}?${drag ? "case=edge&" : ""}open=true&dir=${direction}`;
    console.info("Navigation", key, src);
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{margin:0;overflow:hidden}iframe{display:block;border:0}button{position:absolute;left:364px;top:40px;width:24px;height:32px}</style>
        <iframe src="${src}" width="${width}" height="${height}"></iframe><button>+</button>
        <script>
        history.replaceState(null,"","?src="+encodeURIComponent("${src}"));
        addEventListener("load",()=> (${observe.toString()})("${key}","${direction}",${drag},{width:${width},height:${height}},${measureMenu.toString()},${checkMenuFallback.toString()}));
        </script>`);
    return;
  }
  if (phase === "after" && request.method === "GET") {
    if (captures.has(url.pathname)) {
      response.writeHead(204).end();
    } else {
      pending.set(url.pathname, response);
      response.setTimeout(15_000, () => {
        response.writeHead(408).end();
      });
    }
    return;
  }
  if (!phase || request.method !== "POST") {
    throw new Error("Unexpected request");
  }
  if (phase === "before" || phase === "after") {
    const png = await buffer(request);
    const image = PNG.sync.read(png);
    const scale = Number(url.searchParams.get("scale"));
    if (
      image.width !== width * scale ||
      image.height !== height * scale ||
      !image.data.some((v, i) => v !== image.data[i % 4])
    ) {
      throw new Error("Blank or mis-sized crop");
    }
    await writeFile(
      `${process.env.RUNNER_TEMP}/browser-verification/${key}-${phase}.png`,
      png
    );
    console.info(key, phase, image.width, image.height, url.search);
    captures.add(url.pathname);
    pending.get(url.pathname)?.writeHead(204).end();
    pending.delete(url.pathname);
  } else {
    const body = await text(request);
    if (
      process.env.GITHUB_ACTIONS === "true" &&
      !/iPhone.*AppleWebKit.*Mobile.*Safari/u.test(
        request.headers["user-agent"] ?? ""
      )
    ) {
      throw new Error("Expected an iPhone Safari observation");
    }
    console.info(key, phase, body);
    if (phase === "passed") {
      passes.add(key);
    }
  }
  response.writeHead(204).end();
};
const handle = async (request: IncomingMessage, response: ServerResponse) => {
  const url = new URL(request.url ?? "/", origin);
  response.setHeader("cache-control", "no-store");
  if (
    request.headers.host !== url.host ||
    url.origin !== origin ||
    (request.headers.origin !== undefined && request.headers.origin !== origin)
  ) {
    throw new Error("Unexpected origin");
  }
  const match = route.exec(url.pathname)?.groups;
  if (match) {
    await menuRequest(request, response, url, match);
    return;
  }

  if (url.pathname === "/results") {
    response
      .writeHead(passes.size === 12 && captures.size === 24 ? 200 : 500)
      .end(
        `${passes.size} cases passed with ${captures.size} fixture pictures.\n`
      );
    return;
  }
  if (request.method !== "GET" || url.pathname.startsWith("//")) {
    throw new Error("Invalid fixture request");
  }
  const compact = url.searchParams.get("case") === "edge";
  const target = new URL(
    url.pathname + url.search,
    compact ? blocked.url : upstream
  );
  const result = await fetch(target, {
    redirect: "manual",
    headers: { accept: request.headers.accept ?? "*/*" },
  });
  if (compact) {
    response.setHeader("content-security-policy", "script-src 'none'");
  }
  response.setHeader(
    "content-type",
    result.headers.get("content-type") ?? "application/octet-stream"
  );
  response
    .writeHead(result.status)
    .end(Buffer.from(await result.arrayBuffer()));
};
createServer((request, response) => {
  // oxlint-disable-next-line promise/prefer-await-to-callbacks -- Node HTTP requires a synchronous listener.
  void handle(request, response).catch((error: unknown) => {
    console.error(String(error));
    response.writeHead(500).end();
  });
}).listen(4183, "127.0.0.1");
