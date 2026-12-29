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

const scriptElements = /<script\b[^>]*>[\s\S]*?<\/script>/giu;
const modulePreloads =
  /<link\b[^>]*\brel=(?:"modulepreload"|'modulepreload'|modulepreload)\b[^>]*>/giu;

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
      const target = new URL(request.url ?? "/", upstream);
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
      });
    },
    url: new URL(`http://127.0.0.1:${address.port}/`),
  };
};
