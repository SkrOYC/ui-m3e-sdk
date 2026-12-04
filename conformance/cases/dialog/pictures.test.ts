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
import { expect, test } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { assertMatchesPicture } from "../../pictures/compare.js";
import { registerPictureTests } from "../navigation/pictures.js";
import {
  discardHeadline,
  discardTrigger,
  editorHeadline,
  editorTrigger,
  scrollHeadline,
  scrollTrigger,
} from "./shared.js";

registerPictureTests("dialog");

const pictures = [
  {
    name: "scroll-stacked-rtl",
    query: "case=scroll&text=large&dir=rtl",
    width: 360,
    height: 512,
    trigger: scrollTrigger,
    headline: scrollHeadline,
  },
  {
    name: "compact-discard",
    query: "case=editor",
    width: 360,
    height: 460,
    trigger: editorTrigger,
    headline: editorHeadline,
  },
  {
    name: "expanded-editor-end",
    query: "case=editor&placement=end",
    width: 900,
    height: 460,
    trigger: editorTrigger,
    headline: editorHeadline,
  },
] as const;

for (const picture of pictures) {
  for (const framework of frameworks) {
    test(`${framework} Dialog matches the ${picture.name} picture`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({
        width: picture.width,
        height: picture.height,
      });
      await page.emulateMedia({
        colorScheme: picture.name === "compact-discard" ? "dark" : "light",
        forcedColors: "none",
        reducedMotion: "reduce",
      });
      await page.goto(`/cases/dialog/${framework}?${picture.query}`);
      await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
        "data-ready",
        ""
      );
      await page.addStyleTag({ url: "/cases/navigation/picture-fixture.css" });
      await page.addStyleTag({ url: "/cases/menu/overlay-picture.css" });
      await page.addStyleTag({ url: "/cases/dialog/picture-fixture.css" });
      await page.evaluate(async () => {
        await Promise.all([
          document.fonts.load('400 16px "Fixture Roboto"'),
          document.fonts.load('500 16px "Fixture Roboto"'),
        ]);
      });
      await page.getByRole("button", { name: picture.trigger }).click();
      const dialog = page.getByRole("dialog", { name: picture.headline });
      await expect(dialog).toHaveCSS("opacity", "1");
      if (picture.name === "compact-discard") {
        await dialog
          .getByRole("textbox", { name: "Title" })
          .fill("Project sync");
        await dialog.getByRole("button", { name: discardTrigger }).click();
        await expect(
          page.getByRole("alertdialog", { name: discardHeadline })
        ).toHaveCSS("opacity", "1");
      }
      await page.mouse.move(picture.width - 1, picture.height - 1);
      const actual = await page.screenshot({
        animations: "disabled",
        scale: "css",
      });
      await assertMatchesPicture(
        actual,
        new URL(
          `baselines/${testInfo.project.name}/${picture.name}.png`,
          import.meta.url
        )
      );
    });
  }
}
