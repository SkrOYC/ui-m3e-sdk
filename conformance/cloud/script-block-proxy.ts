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

import { createServer } from "node:http";
import type { ServerResponse } from "node:http";

const scriptElements = /<script\b[^>]*>[\s\S]*?<\/script>/giu;
const modulePreloads =
  /<link\b[^>]*\brel=(?:"modulepreload"|'modulepreload'|modulepreload\b)[^>]*>/giu;
const positiveInteger = /^[1-9]\d*$/u;

const escapeAttribute = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const serveViewportHost = (
  incoming: URL,
  method: string,
  response: ServerResponse
): void => {
  const width = incoming.searchParams.get("width") ?? "";
  const height = incoming.searchParams.get("height") ?? "";
  const src = incoming.searchParams.get("src") ?? "";
  if (
    !positiveInteger.test(width) ||
    !positiveInteger.test(height) ||
    !src.startsWith("/") ||
    src.startsWith("//")
  ) {
    response.statusCode = 400;
    response.end("Invalid viewport parameters.");
    return;
  }
  const hostHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Viewport host</title><style>html,body{margin:0;padding:0;overflow:hidden;}iframe{display:block;border:0;width:${width}px;height:${height}px;}</style></head><body><iframe src="${escapeAttribute(src)}"></iframe></body></html>`;
  response.statusCode = 200;
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.setHeader("cache-control", "no-store");
  response.end(method === "HEAD" ? undefined : hostHtml);
};

export interface ScriptBlockProxy {
  readonly close: () => Promise<void>;
  readonly url: URL;
}

export const startScriptBlockProxy = async (
  upstream: URL
): Promise<ScriptBlockProxy> => {
  const server = createServer((request, response) => {
    const forward = async (): Promise<void> => {
      const method = request.method ?? "GET";
      if (method !== "GET" && method !== "HEAD") {
        response.statusCode = 405;
        response.end("Method Not Allowed");
        return;
      }
      const rawUrl = request.url ?? "/";
      const incoming = new URL(rawUrl, "http://127.0.0.1");
      if (incoming.pathname === "/__viewport__") {
        serveViewportHost(incoming, method, response);
        return;
      }
      const target = new URL(rawUrl, upstream);
      if (target.origin !== upstream.origin) {
        response.statusCode = 400;
        response.end("Invalid proxy target.");
        return;
      }
      const fetched = await fetch(target, {
        headers: {
          accept: request.headers.accept ?? "*/*",
        },
        method,
        redirect: "manual",
      });
      const contentType = fetched.headers.get("content-type") ?? "";
      response.statusCode = fetched.status;
      if (contentType.toLowerCase().includes("text/html")) {
        const rawHtml = await fetched.text();
        const html = rawHtml
          .replaceAll(scriptElements, "")
          .replaceAll(modulePreloads, "");
        response.setHeader("content-type", "text/html; charset=utf-8");
        response.setHeader("cache-control", "no-store");
        response.end(method === "HEAD" ? undefined : html);
        return;
      }
      for (const [name, value] of fetched.headers.entries()) {
        const lower = name.toLowerCase();
        if (
          lower !== "content-encoding" &&
          lower !== "content-length" &&
          lower !== "transfer-encoding"
        ) {
          response.setHeader(name, value);
        }
      }
      const body =
        method === "HEAD"
          ? undefined
          : Buffer.from(await fetched.arrayBuffer());
      response.end(body);
    };

    void forward().catch(() => {
      if (!response.headersSent) {
        response.statusCode = 502;
        response.setHeader("content-type", "text/plain; charset=utf-8");
      }
      response.end("Unable to proxy fixture.");
    });
  });

  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });

  const address = server.address();
  if (address === null || typeof address === "string") {
    server.close();
    throw new Error("Could not bind the loopback script-blocking proxy.");
  }

  return {
    close: async () => {
      // oxlint-disable-next-line promise/avoid-new
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error !== undefined) {
            reject(error);
            return;
          }
          resolve();
        });
        server.closeAllConnections();
      });
    },
    url: new URL(`http://127.0.0.1:${address.port}/`),
  };
};
