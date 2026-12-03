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

import { renderMenu } from "../../../packages/web/src/menu/server.js";
import { boundsInViewport } from "./initial-placement.js";
import { fixtureIcon, items, menuLabel } from "./shared.js";

const viewport = { width: 1000, height: 800 };
const secondLabel = "Other actions";

test.use({ javaScriptEnabled: false, viewport });

// The second Menu sits in normal flow after the first, so its trigger is an
// acceptable anchor for the first popup in engines without `anchor-scope`.
for (const secondOpen of [false, true]) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`an initially open Menu uses its own trigger with a later ${secondOpen ? "open" : "closed"} Menu in ${dir}`, async ({
      page,
    }) => {
      const path = `/cases/menu/web?open=true&dir=${dir}`;
      await page.route(`**${path}`, async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        const secondMenu = renderMenu({
          id: "second-menu",
          defaultOpen: secondOpen,
          icon: fixtureIcon,
          items,
          label: secondLabel,
        });
        await route.fulfill({
          response,
          body: body.replace("</main>", `${secondMenu}</main>`),
        });
      });
      await page.goto(path);

      const first = await boundsInViewport(
        page.getByRole("button", { name: menuLabel }),
        viewport
      );
      const second = await boundsInViewport(
        page.getByRole("button", { name: secondLabel }),
        viewport
      );
      expect(second.x !== first.x || second.y !== first.y).toBe(true);

      const names = secondOpen ? [menuLabel, secondLabel] : [menuLabel];
      await Promise.all(
        names.map(async (name) => {
          const trigger = await boundsInViewport(
            page.getByRole("button", { name }),
            viewport
          );
          const popup = await boundsInViewport(
            page.getByRole("menu", { name }),
            viewport
          );
          const triggerStart =
            dir === "ltr" ? trigger.x : trigger.x + trigger.width;
          const popupStart = dir === "ltr" ? popup.x : popup.x + popup.width;
          expect(popupStart).toBeCloseTo(triggerStart, 1);
          expect(popup.y - (trigger.y + trigger.height)).toBe(4);
        })
      );
    });
  }
}
