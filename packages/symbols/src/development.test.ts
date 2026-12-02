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

import { afterEach, describe, expect, it, vi } from "vitest";

import { observeDevelopmentSymbols } from "./development.js";

const simulateFontFailure = (userAgent: string) => {
  const fontLoading = vi
    .fn<FontFaceSet["load"]>()
    .mockRejectedValue(new Error("Network error"));
  const report = vi.spyOn(console, "warn").mockReturnValue(undefined);
  const stylesheet = new EventTarget();
  const appendStylesheet = vi.fn<() => void>();
  const symbol = { getAttribute: () => "home" };
  vi.stubGlobal("navigator", { userAgent });
  vi.stubGlobal("document", {
    createElement: () => stylesheet,
    fonts: { load: fontLoading },
    head: { append: appendStylesheet },
    querySelectorAll: () => [symbol, symbol],
  });
  vi.stubGlobal(
    "MutationObserver",
    class {
      observe = vi.fn<MutationObserver["observe"]>();
    }
  );

  observeDevelopmentSymbols("/symbols/");
  stylesheet.dispatchEvent(new Event("load"));

  return { appendStylesheet, fontLoading, report };
};

describe("development symbol reports", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reports a failed font load once and names the symbol", async () => {
    const { appendStylesheet, fontLoading, report } = simulateFontFailure(
      "AppleWebKit/537.36 Chrome/143.0.0.0"
    );
    await vi.waitFor(() => {
      expect(report).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(/^\[symbol\.load-failure\].*name: home$/u)
      );
    });
    expect(fontLoading).toHaveBeenCalledOnce();
    expect(appendStylesheet).toHaveBeenCalledOnce();
  });

  it("lets WebKit request the stylesheet without probing its font-loading state", () => {
    const { appendStylesheet, fontLoading, report } = simulateFontFailure(
      "AppleWebKit/605.1.15 Safari/605.1.15"
    );
    expect(appendStylesheet).toHaveBeenCalledOnce();
    expect(fontLoading).not.toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
  });
});
