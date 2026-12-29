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

import { waitForFixture } from "./checks.js";

const scriptTimeout = 30_000;
const pageLoadTimeout = 60_000;
const requestTimeout = 90_000;
const sessionIdPath = /^session\/[^/]+/u;
const loopbackIpv4 = /^127(?:\.\d{1,3}){3}$/u;

export interface WindowRect {
  readonly height: number;
  readonly width: number;
}

export interface Session {
  readonly capabilities: unknown;
  readonly evaluate: <Input>(
    check: (input: Input) => unknown,
    input: Input,
    ready: string | null
  ) => Promise<unknown>;
  readonly getWindowRect: () => Promise<WindowRect>;
  readonly navigate: (url: URL) => Promise<void>;
  readonly setWindowRect: (rect: WindowRect) => Promise<void>;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isLoopbackUrl = (url: URL): boolean =>
  url.hostname === "localhost" ||
  url.hostname === "localhost." ||
  url.hostname === "[::1]" ||
  loopbackIpv4.test(url.hostname);

export const webdriver = (endpoint: URL, authorization: string | undefined) => {
  const baseUrl = new URL(endpoint);
  if (
    baseUrl.protocol !== "https:" &&
    (baseUrl.protocol !== "http:" || !isLoopbackUrl(baseUrl))
  ) {
    throw new Error("WEBDRIVER_URL must use HTTPS outside loopback.");
  }
  const request = async (
    method: "GET" | "POST" | "DELETE",
    path: string,
    body?: object
  ): Promise<unknown> => {
    const command = `${method} ${path.replace(sessionIdPath, "session/{id}")}`;
    let response: Response;
    try {
      const headers = new Headers();
      if (authorization !== undefined) {
        headers.set("authorization", authorization);
      }
      if (body !== undefined) {
        headers.set("content-type", "application/json; charset=utf-8");
      }
      const init: RequestInit = {
        headers,
        method,
        redirect: "error",
        signal: AbortSignal.timeout(requestTimeout),
      };
      if (method !== "GET" && body !== undefined) {
        init.body = JSON.stringify(body);
      }
      response = await fetch(new URL(path, baseUrl), init);
    } catch {
      throw new Error(
        `WebDriver ${command} could not send the request or timed out.`
      );
    }
    if (!response.ok) {
      throw new Error(`WebDriver ${command} returned HTTP ${response.status}.`);
    }
    const data: unknown = await response.json().catch(() => null);
    if (!isObject(data) || !("value" in data)) {
      throw new Error(`WebDriver ${command} returned an invalid response.`);
    }
    return data.value;
  };

  const withSession = async (
    capabilities: Record<string, unknown>,
    run: (session: Session) => Promise<void>
  ): Promise<void> => {
    const value = await request("POST", "session", {
      capabilities: {
        alwaysMatch: {
          ...capabilities,
          timeouts: { pageLoad: pageLoadTimeout, script: scriptTimeout },
        },
        firstMatch: [{}],
      },
    });
    if (
      !isObject(value) ||
      typeof value.sessionId !== "string" ||
      value.sessionId === ""
    ) {
      throw new Error("WebDriver did not return a session ID.");
    }

    const path = `session/${encodeURIComponent(value.sessionId)}`;
    const close = async () => {
      await request("DELETE", path);
    };
    try {
      await run({
        capabilities: value.capabilities,
        evaluate: async (check, input, ready) => {
          const script =
            ready === null
              ? `
                const [input, done] = arguments;
                Promise.resolve().then(
                  () => (${check.toString()})(input)
                ).then(
                  (value) => done({ value }),
                  (error) => done({ error: String(error) })
                );
              `
              : `
                const [input, ready, done] = arguments;
                (${waitForFixture.toString()})(ready).then(
                  () => (${check.toString()})(input)
                ).then(
                  (value) => done({ value }),
                  (error) => done({ error: String(error) })
                );
              `;
          const result = await request("POST", `${path}/execute/async`, {
            args: ready === null ? [input] : [input, ready],
            script,
          });
          if (!isObject(result) || !("value" in result)) {
            const error = isObject(result) ? result.error : undefined;
            throw new Error(
              typeof error === "string"
                ? error
                : "The in-page check returned an invalid result."
            );
          }
          return result.value;
        },
        getWindowRect: async () => {
          const rect = await request("GET", `${path}/window/rect`);
          if (
            !isObject(rect) ||
            typeof rect.width !== "number" ||
            typeof rect.height !== "number"
          ) {
            throw new Error("WebDriver returned an invalid window rect.");
          }
          return { height: rect.height, width: rect.width };
        },
        navigate: async (url) => {
          await request("POST", `${path}/url`, { url: url.href });
        },
        setWindowRect: async (rect) => {
          await request("POST", `${path}/window/rect`, {
            height: Math.round(rect.height),
            width: Math.round(rect.width),
          });
        },
      });
    } catch (error: unknown) {
      try {
        await close();
      } catch (error_: unknown) {
        const detail =
          error_ instanceof Error
            ? error_.message
            : "WebDriver session cleanup failed.";
        const reason =
          error instanceof Error ? error.message : "WebDriver session failed.";
        throw new AggregateError([error, error_], `${reason} ${detail}`, {
          cause: error_,
        });
      }
      throw error;
    }
    await close();
  };

  return { withSession };
};
