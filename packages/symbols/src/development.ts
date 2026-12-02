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

import { reportDiagnostic } from "@ui-m3e-sdk/core/diagnostics";

const attribute = "data-ui-m3e-symbol";
const selector = `[${attribute}]`;

export const observeDevelopmentSymbols = (assetPath: string): void => {
  const seen = new Set<string>();
  const { userAgent } = navigator;
  // WebKit can report a failed face as unloaded, or a loading face as failed.
  const reliableFontLoading =
    !userAgent.includes("AppleWebKit/") ||
    /(?:Chromium|Chrome)\//u.test(userAgent);

  const observeElement = (element: Element): void => {
    const name = element.getAttribute(attribute);
    if (name === null || name.length === 0 || seen.has(name)) {
      return;
    }
    seen.add(name);

    const report = (): void => {
      reportDiagnostic("symbol.load-failure", { name });
    };
    // Exclude malformed values before building a request URL or font shorthand.
    if (!/^[a-z0-9_]+$/u.test(name)) {
      report();
      return;
    }

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${assetPath}${name}.css`;
    link.addEventListener("error", report, { once: true });
    if (reliableFontLoading) {
      link.addEventListener(
        "load",
        () => {
          const families = document.fonts;
          const face = `1em "UI M3E Symbol ${name}"`;
          const check = async (): Promise<void> => {
            try {
              const fonts = await families.load(face);
              if (fonts.length === 0) {
                report();
              }
            } catch {
              report();
            }
          };
          // The load event dispatches synchronously while the font load settles asynchronously.
          void check();
        },
        { once: true }
      );
    }

    document.head.append(link);
  };

  const observeSubtree = (root: ParentNode): void => {
    for (const element of root.querySelectorAll(selector)) {
      observeElement(element);
    }
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === "attributes" &&
        mutation.target instanceof Element
      ) {
        observeElement(mutation.target);
      }

      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          observeElement(node);
          observeSubtree(node);
        }
      }
    }
  });
  observer.observe(document, {
    attributeFilter: [attribute],
    attributes: true,
    childList: true,
    subtree: true,
  });
  observeSubtree(document);
};
