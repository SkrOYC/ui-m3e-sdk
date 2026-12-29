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

const elementKey = "element-6066-11e4-a52e-4f735466cecf";

export interface Session {
  readonly screenshot: (selector: string) => Promise<Buffer>;
  readonly scroll: (
    x: number,
    y: number,
    distance: number,
    touch: boolean
  ) => Promise<void>;
  readonly capabilities: unknown;
  readonly evaluate: <Input>(
    check: (input: Input) => unknown,
    input: Input,
    ready: string | null
  ) => Promise<unknown>;
  readonly navigate: (url: URL) => Promise<void>;
  readonly switchToFrame: (index: number | null) => Promise<void>;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isLoopbackUrl = (url: URL): boolean =>
  url.hostname === "localhost" ||
  url.hostname === "localhost." ||
  url.hostname === "[::1]" ||
  loopbackIpv4.test(url.hostname);

const simulatorErrors = [
  [/remote automation|allow automation/iu, "remote automation"],
  [/RWISimulator|web inspector/iu, "simulator inspector discovery"],
  [
    /matching|capabilit|no .*device|no .*simulator/iu,
    "simulator matching or capabilities",
  ],
  [/already|in use|busy/iu, "existing automation session"],
  [/launch|start Safari/iu, "Safari launch"],
  [/timed? out|timeout/iu, "driver timeout"],
  [/connect|communicat/iu, "driver connection"],
] as const;

const simulatorDiagnostic = (data: unknown): string => {
  if (!isObject(data) || !isObject(data.value)) {
    return "invalid response";
  }
  const { error, message } = data.value;
  const code =
    error === "session not created" ||
    error === "invalid argument" ||
    error === "unknown error"
      ? error
      : "other error";
  const topics =
    typeof message === "string"
      ? simulatorErrors
          .filter(([pattern]) => pattern.test(message))
          .map(([, topic]) => topic)
      : [];
  return `${code}, ${topics.length === 0 ? "unclassified simulator failure" : `driver mentioned ${topics.join(", ")}`}`;
};

export const webdriver = (endpoint: URL, authorization: string | undefined) => {
  const baseUrl = new URL(endpoint);
  if (
    baseUrl.protocol !== "https:" &&
    (baseUrl.protocol !== "http:" || !isLoopbackUrl(baseUrl))
  ) {
    throw new Error("WEBDRIVER_URL must use HTTPS outside loopback.");
  }
  const request = async (
    method: "POST" | "DELETE" | "GET",
    path: string,
    body?: object,
    simulator = false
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
      if (body !== undefined) {
        init.body = JSON.stringify(body);
      }
      response = await fetch(new URL(path, baseUrl), init);
    } catch {
      throw new Error(
        `WebDriver ${command} could not send the request or timed out.`
      );
    }
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code =
        isObject(data) && isObject(data.value) ? data.value.error : null;
      if (code === "invalid session id" || code === "no such window") {
        throw new Error(
          `Runner failure: WebDriver lost its ${code === "no such window" ? "window" : "session"} during ${command} (${code}).`
        );
      }
      if (simulator && isLoopbackUrl(baseUrl)) {
        throw new Error(
          `WebDriver ${command} returned HTTP ${response.status} (${simulatorDiagnostic(data)}).`
        );
      }
      const detail =
        code === "unsupported operation" ||
        code === "unknown command" ||
        code === "invalid argument"
          ? ` (${code})`
          : "";
      throw new Error(
        `WebDriver ${command} returned HTTP ${response.status}${detail}.`
      );
    }
    if (!isObject(data) || !("value" in data)) {
      throw new Error(`WebDriver ${command} returned an invalid response.`);
    }
    return data.value;
  };

  const withSession = async (
    capabilities: Record<string, unknown>,
    run: (session: Session) => Promise<void>
  ): Promise<void> => {
    const value = await request(
      "POST",
      "session",
      {
        capabilities: {
          alwaysMatch: {
            ...capabilities,
            timeouts: { pageLoad: pageLoadTimeout, script: scriptTimeout },
          },
          firstMatch: [{}],
        },
      },
      capabilities["safari:useSimulator"] === true
    );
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
        navigate: async (url) => {
          await request("POST", `${path}/url`, { url: url.href });
        },
        screenshot: async (selector) => {
          const element = await request("POST", `${path}/element`, {
            using: "css selector",
            value: selector,
          });
          if (!isObject(element) || typeof element[elementKey] !== "string") {
            throw new Error("WebDriver did not return a Button element.");
          }
          const id = encodeURIComponent(element[elementKey]);
          const encoded = await request(
            "GET",
            `${path}/element/${id}/screenshot`
          );
          if (typeof encoded !== "string") {
            throw new TypeError(
              "WebDriver did not return an element screenshot."
            );
          }
          return Buffer.from(encoded, "base64");
        },
        scroll: async (x, y, distance, touch) => {
          const move = {
            type: "pointerMove",
            origin: "viewport",
            x,
            y,
            duration: 0,
          };
          const wheel = {
            type: "scroll",
            origin: "viewport",
            x,
            y,
            deltaX: 0,
            deltaY: distance,
            duration: 0,
          };
          const pause = { type: "pause", duration: 200 };
          // Firefox may cap one wheel delta at a page. Retarget the pointer on each new frame.
          const sources = touch
            ? [
                {
                  id: "finger",
                  type: "pointer",
                  parameters: { pointerType: "touch" },
                  actions: [
                    move,
                    { type: "pointerDown", button: 0 },
                    {
                      type: "pointerMove",
                      origin: "viewport",
                      x,
                      y: 5,
                      duration: 120,
                    },
                    { type: "pointerUp", button: 0 },
                  ],
                },
              ]
            : [
                {
                  id: "mouse",
                  type: "pointer",
                  parameters: { pointerType: "mouse" },
                  actions: [move],
                },
                {
                  id: "wheel",
                  type: "wheel",
                  actions: [
                    pause,
                    wheel,
                    pause,
                    wheel,
                    pause,
                    wheel,
                    pause,
                    wheel,
                    pause,
                  ],
                },
              ];
          await request("POST", `${path}/actions`, { actions: sources });
          await request("DELETE", `${path}/actions`);
        },
        switchToFrame: async (index) => {
          await request("POST", `${path}/frame`, { id: index });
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
