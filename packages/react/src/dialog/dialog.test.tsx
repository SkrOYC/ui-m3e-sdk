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

import {
  Dialog as FoundationDialog,
  DialogContent,
} from "@ui-sdk/react/dialog";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { renderDialog } from "../../../web/src/dialog/server.js";
import { Dialog, DialogBody } from "./index.js";

describe("Dialog server rendering", () => {
  it("renders a real name for an initially open body-only dialog without browser globals", () => {
    expect(globalThis).not.toHaveProperty("document");
    const react = renderToStaticMarkup(
      <Dialog
        defaultOpen
        trigger="Share project"
        parts={[{ key: "body", part: "body", content: "Details" }]}
      />
    );
    const web = renderDialog({
      id: "share",
      defaultOpen: true,
      trigger: "Share project",
      parts: [{ part: "body", text: "Details" }],
    });
    for (const markup of [react, web]) {
      const label = /aria-labelledby="(?<label>[^"]+)"/u.exec(markup)?.groups
        ?.label;
      expect(label).toBeTruthy();
      expect(markup).toContain(`id="${label}"`);
      expect(markup).toContain("Share project");
    }
  });

  it("retains Foundation's generated ID for a directly composed body", () => {
    const markup = renderToStaticMarkup(
      <FoundationDialog defaultOpen>
        <DialogContent>
          <DialogBody>Details</DialogBody>
        </DialogContent>
      </FoundationDialog>
    );
    expect(markup).toMatch(/<p[^>]* id="[^"]+-description"/u);
  });
});
