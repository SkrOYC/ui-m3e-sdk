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
import { isBlank } from "./pictures.js";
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
  const report = async (phase: string, data: object) => {
    const response = await fetch(`/${key}/${phase}`, {
      method: "POST",
      body: JSON.stringify({ ...data, time: new Date().toISOString() }),
    });
    if (!response.ok) {
      throw new Error("Observation rejected");
    }
  };
  const prepare = async () => {
    const frame = document.querySelector("iframe");
    const child = frame?.contentDocument;
    const fixture = child?.querySelector<HTMLElement>("[data-menu-fixture]");
    if (!frame || !child || !fixture) {
      throw new Error("Missing same-origin Menu fixture");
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
    return { frame, child, start, popup };
  };
  try {
    const { frame, child, start, popup } = await prepare();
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
    const timeline: {
      event: string;
      elapsed: number;
      offset: number;
      x?: number;
      y?: number;
    }[] = [];
    let touches = 0;
    let releases = 0;
    let movedTouch = 0;
    const record = (event: TouchEvent | MouseEvent) => {
      if (!event.isTrusted) {
        return;
      }
      if (event.type === "touchstart") {
        touches += 1;
      }
      if (event.type === "touchend") {
        releases += 1;
      }
      if (event.type === "touchmove") {
        if (movedTouch === touches) {
          return;
        }
        movedTouch = touches;
      }
      const now = performance.now();
      if (!trusted.has(event.type)) {
        trusted.set(event.type, now);
      }
      const point = "changedTouches" in event ? event.changedTouches[0] : event;
      timeline.push({
        x: point?.clientX,
        y: point?.clientY,
        event: event.type,
        elapsed: now - (trusted.get("touchstart") ?? now),
        offset: popup.scrollTop,
      });
    };
    for (const name of [
      "touchstart",
      "touchmove",
      "touchend",
      "touchcancel",
      "click",
    ] as const) {
      target.addEventListener(name, record, { passive: true });
    }
    await report("ready", {
      src: child.URL,
      ua: navigator.userAgent,
      visible: document.visibilityState,
      viewport: visualViewport && {
        width: visualViewport.width,
        height: visualViewport.height,
        scale: visualViewport.scale,
      },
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
    const visibleRow = (row: DOMRect, box: DOMRect) =>
      row.width > 0 &&
      row.height > 0 &&
      row.top >= Math.max(0, box.top - 1) &&
      row.bottom <= Math.min(expectedViewport.height, box.bottom + 1) &&
      row.left >= Math.max(0, box.left - 1) &&
      row.right <= Math.min(expectedViewport.width, box.right + 1) &&
      last.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const readRow = () => {
      const row = last.getBoundingClientRect();
      const box = popup.getBoundingClientRect();
      const cx = row.left + row.width / 2;
      const cy = row.top + row.height / 2;
      const hit =
        document.elementFromPoint(cx, cy) === frame &&
        last.contains(child.elementFromPoint(cx, cy));
      const offset = popup.scrollTop;
      const maximum = popup.scrollHeight - popup.clientHeight;
      return { row, box, hit, offset, maximum };
    };
    const readInput = async () => {
      const deadline = performance.now() + 60_000;
      let expectedTouches = 1;
      let initialOffset = start.scrollTop;
      let lastOffset = 0;
      let changed = 0;
      const needsMore = (elapsed: number, offset: number, maximum: number) =>
        drag &&
        expectedTouches === 1 &&
        offset > 0 &&
        offset < maximum - 1 &&
        elapsed - changed > 120 &&
        elapsed < 2000;
      while (performance.now() < deadline) {
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
        const began = trusted.get("touchstart");
        if (began === undefined) {
          continue;
        }
        const moved = movedTouch === touches;
        const clicked = trusted.has("click");
        const ended =
          !trusted.has("touchcancel") &&
          touches === releases &&
          touches === expectedTouches;
        const { row, box, hit, offset, maximum } = readRow();
        const elapsed = performance.now() - began;
        if (offset !== lastOffset) {
          changed = elapsed;
          lastOffset = offset;
        }
        if (ended && moved && needsMore(elapsed, offset, maximum)) {
          expectedTouches += 1;
          initialOffset = offset;
          // oxlint-disable-next-line eslint/no-await-in-loop -- The original touchstart remains the deadline origin.
          await report("again", { elapsed, offset, maximum });
          continue;
        }
        const reached =
          ended &&
          elapsed <= 3000 &&
          (drag
            ? moved &&
              offset > initialOffset &&
              offset >= maximum - 1 &&
              hit &&
              visibleRow(row, box)
            : clicked && checked() === "false");
        if (reached || elapsed > 3000) {
          return {
            elapsed,
            trusted: [...trusted.keys()],
            timeline,
            touches,
            releases,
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
      // Log late delivery once without reconsidering the failed three-second sample.
      // oxlint-disable-next-line promise/avoid-new
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 1000);
      });
      await report("failed", {
        reason: "No timely trusted Menu gesture result",
        timeline,
        offset: popup.scrollTop,
      });
      return;
    }
    const landed = ({
      row,
      box,
      hit,
      offset,
      maximum,
    }: ReturnType<typeof readRow>) =>
      hit &&
      visibleRow(row, box) &&
      maximum > 0 &&
      offset >= maximum - 1 &&
      offset <= maximum;
    const settle = async () => {
      const deadline = performance.now() + 3000;
      let stationarySince = 0;
      let previous: number | undefined;
      do {
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
        const sample = readRow();
        const now = performance.now();
        if (drag && (!landed(sample) || previous !== sample.offset)) {
          stationarySince = now;
          previous = landed(sample) ? sample.offset : undefined;
          continue;
        }
        if (
          now <= deadline &&
          (!drag || now - stationarySince >= 120) &&
          !popup
            .getAnimations({ subtree: true })
            .some(
              (effect) => effect.pending || effect.playState === "running"
            ) &&
          !popup.querySelector("[data-ui-m3e-menu-ripple]")
        ) {
          return {
            ...sample,
            stationaryMs: drag ? now - stationarySince : undefined,
          };
        }
      } while (performance.now() < deadline);
      throw new Error("Menu animation or final row did not settle");
    };
    const captureResult = async () => {
      const landing = await settle();
      await report("observed", landing);
      // Preserve the native result before the shared visibility check scrolls individual rows.
      const capture = await fetch(`/${key}/after`);
      if (capture.status !== 204) {
        throw new Error("Missing post-gesture crop");
      }
      const captured = readRow();
      if (drag && (!landed(captured) || captured.offset !== landing.offset)) {
        throw new Error(
          "Final row moved or became inaccessible during capture"
        );
      }
    };
    await captureResult();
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
  } catch (error) {
    await report("failed", { reason: String(error) });
  }
};

const origin = "http://127.0.0.1:4183";
const upstream = new URL(process.env.WEBDRIVER_FIXTURE_URL ?? "");
if (upstream.hostname !== "127.0.0.1" || upstream.protocol !== "http:") {
  throw new Error("Expected a loopback fixture");
}
const blocked = await startScriptBlockProxy(upstream);
const route =
  /^\/(?<key>(?<adapter>svelte|react|web)-(?<direction>ltr|rtl)-(?<gesture>drag|tap))(?:\/(?<phase>before|after|ready|again|input|observed|passed|failed|status|select))?$/u;
const captures = new Set<string>();
const passes = new Set<string>();
const states = new Map<string, { phase: string; target?: unknown }>();
const pending = new Map<string, ServerResponse>();

let connected = false;
let selected = "";

const pilot = () => {
  const button = document.querySelector("button");
  if (!button) {
    throw new Error("Missing pilot control");
  }
  const sequence = ["touchstart", "touchend", "click"];
  const events: string[] = [];
  document.addEventListener("visibilitychange", () => {
    events.length = 0;
  });
  for (const name of [...sequence, "touchcancel"]) {
    button.addEventListener(
      name,
      (event) => {
        if (event.type === "touchstart") {
          events.length = 0;
        }
        if (
          !event.isTrusted ||
          document.visibilityState !== "visible" ||
          event.type !== sequence[events.length]
        ) {
          events.length = 0;
          return;
        }
        events.push(event.type);
        if (event instanceof MouseEvent && event.type === "click") {
          void fetch("/pilot/passed", {
            method: "POST",
            body: JSON.stringify({
              events,
              x: event.clientX,
              y: event.clientY,
              innerWidth,
              innerHeight,
            }),
          });
        }
      },
      { passive: true }
    );
  }
  requestAnimationFrame(() => {
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    if (document.elementFromPoint(x, y) === button) {
      void fetch("/pilot/ready", {
        method: "POST",
        body: JSON.stringify({
          x,
          y,
          innerWidth,
          innerHeight,
          devicePixelRatio,
        }),
      });
    }
  });
};

const viewport = `<meta name="viewport" content="width=device-width,initial-scale=1">
  <style>body{margin:0;overflow:hidden}iframe{display:block;border:0}aside{position:absolute;left:364px;top:40px;width:24px;height:32px;background:#00ff66}</style>`;
const gutter = '<aside aria-hidden="true"></aside>';

const navigation = `<script>
  async function checkRoute() {
    const response = await fetch("/next");
    if (response.ok) {
      const path = await response.text();
      if (path !== location.pathname && ${route}.test(path)) {
        location.replace(path);
        return;
      }
    }
    setTimeout(checkRoute, 250);
  }
  checkRoute();
</script>`;

const safariRequest = (request: IncomingMessage) =>
  process.env.GITHUB_ACTIONS !== "true" ||
  /iPhone.*AppleWebKit.*Mobile.*Safari/u.test(
    request.headers["user-agent"] ?? ""
  );

const servePilot = async (
  request: IncomingMessage,
  response: ServerResponse,
  url: URL
) => {
  if (url.pathname === "/pilot/status" && request.method === "GET") {
    response.end(JSON.stringify(states.get("pilot") ?? { phase: "loading" }));
    return true;
  }
  if (
    request.method === "POST" &&
    !selected &&
    ((url.pathname === "/pilot/ready" && !states.has("pilot")) ||
      (url.pathname === "/pilot/passed" &&
        states.get("pilot")?.phase === "ready"))
  ) {
    console.info("Pilot", url.pathname, new Date().toISOString());
    await recordObservation(
      "pilot",
      url.pathname.slice("/pilot/".length),
      request
    );
    response.writeHead(204).end();
    return true;
  }
  if (request.method !== "GET") {
    return false;
  }
  switch (url.pathname) {
    case "/pilot": {
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(`<!doctype html><title>Menu pilot</title>${viewport}
        <button style="position:absolute;left:100px;top:180px;width:160px;height:80px">Check touch</button>
        ${gutter}<script>(${pilot.toString()})();</script>${navigation}`);
      return true;
    }
    case "/next": {
      if (!safariRequest(request)) {
        response.writeHead(403).end();
        return true;
      }
      connected = true;
      response.end(selected);
      return true;
    }
    case "/connected": {
      response
        .writeHead(connected ? 200 : 503)
        .end(connected ? "ready" : "waiting");
      return true;
    }
    default: {
      return false;
    }
  }
};

const chooseCase = (
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  key: string
) => {
  if (
    request.method !== "POST" ||
    !connected ||
    states.get("pilot")?.phase !== "passed" ||
    states.has(key) ||
    selected === `/${key}` ||
    url.search
  ) {
    response.writeHead(409).end();
    return;
  }
  console.info("Selected", key, new Date().toISOString());
  selected = `/${key}`;
  response.writeHead(204).end();
};

const recordObservation = async (
  key: string,
  phase: string,
  request: IncomingMessage
) => {
  const body = await text(request);
  if (!safariRequest(request)) {
    throw new Error("Expected an iPhone Safari observation");
  }
  console.info(key, phase, body);
  states.set(key, {
    phase,
    target: phase === "ready" ? (JSON.parse(body) as unknown) : undefined,
  });
  if (phase === "passed" && key !== "pilot") {
    passes.add(key);
  }
};

const fixtureCrop = async (
  request: IncomingMessage,
  url: URL,
  width: number,
  height: number,
  direction: string,
  observation: string | undefined,
  phase: "before" | "after"
) => {
  if (observation !== (phase === "before" ? "ready" : "observed")) {
    throw new Error("Unexpected fixture capture phase");
  }
  const png = await buffer(request);
  const image = PNG.sync.read(png);
  const scale = Number(url.searchParams.get("scale"));
  if (
    scale !== 3 ||
    image.width !== width * scale ||
    image.height !== height * scale ||
    isBlank(image)
  ) {
    throw new Error("Blank or mis-sized crop");
  }
  // The page surface extends to the lower outer margin, where Safari can show first-use tips.
  const x = direction === "rtl" ? width - 10 : 10;
  const lower = ((height - 10) * scale * image.width + x * scale) * 4;
  if (
    image.data.readUInt32BE(0) !== image.data.readUInt32BE(lower) ||
    image.data.readUInt32BE(0) !== 0xfe_f7_ff_ff
  ) {
    throw new Error("Obscured or misplaced Menu crop");
  }
  return png;
};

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
  if (phase === "status" && request.method === "GET") {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(states.get(key) ?? { phase: "loading" }));
    return;
  }
  if (!phase && request.method === "GET") {
    const src = `/cases/menu/${adapter}?${drag ? "case=edge&" : ""}open=true&dir=${direction}`;
    console.info("Navigation", key, src);
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(`<!doctype html>${viewport}
        <iframe src="${src}" width="${width}" height="${height}"></iframe>${gutter}
        <script>
        history.replaceState(null,"","?src="+encodeURIComponent("${src}"));
        addEventListener("load",()=> (${observe.toString()})("${key}","${direction}",${drag},{width:${width},height:${height}},${measureMenu.toString()},${checkMenuFallback.toString()}));
        </script>${navigation}`);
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
    const png = await fixtureCrop(
      request,
      url,
      width,
      height,
      direction,
      states.get(key)?.phase,
      phase
    );
    await writeFile(
      `${process.env.RUNNER_TEMP}/browser-verification/${key}-${phase}.png`,
      png
    );
    console.info(key, phase, width * 3, height * 3, url.search);
    captures.add(url.pathname);
    pending.get(url.pathname)?.writeHead(204).end();
    pending.delete(url.pathname);
  } else {
    await recordObservation(key, phase, request);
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
  if (await servePilot(request, response, url)) {
    return;
  }
  const match = route.exec(url.pathname)?.groups;
  if (match) {
    if (match.phase === "select") {
      chooseCase(request, response, url, match.key);
      return;
    }
    if (selected !== `/${match.key}`) {
      response.writeHead(409).end();
      return;
    }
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
