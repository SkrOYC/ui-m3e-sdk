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

for (const framework of ["svelte", "react", "web"]) {
  test(`${framework} text fields submit native values, show validation and reset`, async ({
    page,
  }) => {
    await page.goto(`/cases/text-field/${framework}`);
    await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
    const filled = page.getByRole("textbox", { name: "Display name" });
    const outlined = page.getByRole("textbox", { name: "Email address" });
    const submit = page.getByRole("button", { name: "Save profile" });
    const accessibility = await page.evaluate(
      async () => await window.textFieldFixture.accessibility()
    );
    expect(accessibility.failures).toEqual([]);

    await expect(filled).toHaveAccessibleDescription("Shown on your profile.");
    await expect(outlined).toHaveAccessibleDescription(
      "Used for account messages."
    );
    await expect(filled).toHaveAttribute("required", "");
    await expect(
      page.locator('[data-ui-m3e="text-field-required-mark"]')
    ).toHaveCount(2);

    await filled.fill("");
    await outlined.fill("invalid");
    await submit.click();
    await expect(page).toHaveURL(
      new RegExp(`/cases/text-field/${framework}$`, "u")
    );
    await expect(filled).toBeFocused();
    await expect(filled).toHaveAttribute("aria-invalid", "true");
    await expect(outlined).toHaveAttribute("aria-invalid", "true");
    const errorParts = page.locator('[data-ui-m3e="text-field-error-text"]');
    await Promise.all(
      [
        { input: filled, message: "Enter your display name." },
        { input: outlined, message: "Enter a valid email address." },
      ].map(async ({ input, message }) => {
        const error = errorParts.filter({ hasText: message });
        await expect(error).toBeVisible();
        await expect(error).toHaveText(message);
        await expect(error).toHaveAttribute("id", /\S/u);
        await expect(input).toHaveAccessibleDescription(
          new RegExp(message.replace(".", "\\."), "u")
        );
        const [id, describedBy] = await Promise.all([
          error.getAttribute("id"),
          input.getAttribute("aria-describedby"),
        ]);
        expect(describedBy?.split(/\s+/u)).toContain(id);
      })
    );

    await page.getByRole("button", { name: "Reset profile" }).click();
    await expect(filled).toHaveValue("Ada");
    await expect(outlined).toHaveValue("reader@example.test");
    await expect(filled).toHaveAccessibleDescription("Shown on your profile.");
    await expect(outlined).toHaveAccessibleDescription(
      "Used for account messages."
    );
    await expect(
      page.locator('[data-ui-m3e="text-field-count"]').first()
    ).toHaveText("3 / 1,200");

    await filled.fill("Joséphine");
    await outlined.fill("new@example.test");
    await submit.click();
    await expect(page).toHaveURL(
      /display-name=Jos%C3%A9phine&email=new%40example.test$/u
    );
  });

  test(`${framework} text fields float labels, inherit locale and expose the input to agents`, async ({
    page,
  }) => {
    await page.goto(`/cases/text-field/${framework}`);
    await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
    const input = page.getByRole("textbox", { name: "Display name" });
    const label = page.locator('[data-ui-m3e="text-field-label"]').first();
    const count = page.locator('[data-ui-m3e="text-field-count"]').first();

    await input.fill("");
    await expect(input).toHaveValue("");
    await page.getByRole("button", { name: "Reset profile" }).focus();
    const restingSize = await label.evaluate(
      (part) => getComputedStyle(part).fontSize
    );
    await label.click();
    await expect(input).toBeFocused();
    await expect
      .poll(
        async () =>
          await label.evaluate((part) => getComputedStyle(part).fontSize)
      )
      .not.toBe(restingSize);

    await expect(
      page.locator('[data-ui-m3e="text-field-leading-icon"]')
    ).toHaveCount(2);
    await expect(
      page.locator('[data-ui-m3e="text-field-trailing-icon"]')
    ).toHaveCount(2);
    await expect(
      page.locator('[data-ui-m3e="text-field-leading-icon"]').first()
    ).toHaveAttribute("aria-hidden", "true");
    await expect(
      page.locator('[data-ui-m3e="text-field-trailing-icon"]').first()
    ).toHaveAttribute("aria-hidden", "true");

    const result = await page.evaluate(
      async () => await window.textFieldFixture.setName("Nadia")
    );
    expect(result.ok).toBe(true);
    await expect(input).toHaveValue("Nadia");
    await page.evaluate(() => {
      document.documentElement.lang = "ar-EG";
    });
    await expect(count).toHaveText("٥ / ١٬٢٠٠");
  });

  for (const [density, height] of [
    ["0", 56],
    ["-1", 52],
    ["-2", 48],
    ["-3", 44],
  ] as const) {
    test(`${framework} text fields measure ${String(height)} px at density ${density}`, async ({
      page,
    }) => {
      await page.goto(`/cases/text-field/${framework}?density=${density}`);
      const surfaces = page.locator('[data-ui-m3e="text-field-surface"]');
      await expect(surfaces).toHaveCount(2);
      const parts = await surfaces.all();
      await Promise.all(
        parts.map(async (surface) => {
          await expect
            .poll(async () => {
              const bounds = await surface.boundingBox();
              return bounds?.height;
            })
            .toBe(height);
        })
      );
    });
  }

  test(`${framework} server text fields submit without JavaScript`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(`/cases/text-field/${framework}`);
      const name = page.getByRole("textbox", { name: "Display name" });
      const email = page.getByRole("textbox", { name: "Email address" });
      await expect(name).toHaveAttribute("name", "display-name");
      await expect(email).toHaveAttribute("name", "email");
      const label = page
        .locator('label[data-ui-m3e="text-field-label"]')
        .filter({
          hasText: "Display name",
        });
      await label.click();
      await expect(name).toBeFocused();
      await name.fill("Renée");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page).toHaveURL(
        /display-name=Ren%C3%A9e&email=reader%40example.test$/u
      );
    } finally {
      await context.close();
    }
  });
}

test("web adopts equivalent server markup in place", async ({ page }) => {
  await page.goto("/cases/text-field/web");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  expect(await page.evaluate(() => window.textFieldFixture.keepsInputs())).toBe(
    true
  );
  const result = await page.evaluate(() =>
    window.textFieldFixture.equivalence()
  );
  expect(result.failures).toEqual([]);
  const parity = await page.evaluate(() => window.textFieldFixture.parity());
  expect(parity.parts.length).toBeGreaterThan(0);
  expect(parity.parts.map((part) => part.tag)).not.toContain(
    "ui-m3e-text-field"
  );
  expect(parity.parts.map((part) => part.tag)).not.toContain("ui-input");
  expect(
    parity.parts.filter((part) => part.tag === "ui-field-label")
  ).toHaveLength(2);
});

test("web upgrades a bare field with a value assigned before definition", async ({
  page,
}) => {
  await page.goto("/cases/text-field/web?probe=bare");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  const host = page.locator("ui-m3e-text-field");
  const input = page.getByRole("textbox", { name: "Bare field" });
  await expect(input).toHaveValue("before upgrade");
  await expect(page.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
    "14 / 20"
  );
  await host.evaluate((element) => {
    Reflect.set(element, "value", "after upgrade");
  });
  await expect(input).toHaveValue("after upgrade");

  await page.goto("/cases/text-field/web?probe=upgrade");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  await expect(page.getByRole("textbox", { name: "Display name" })).toHaveValue(
    "before upgrade"
  );
  expect(await page.evaluate(() => window.textFieldFixture.keepsInputs())).toBe(
    true
  );
});

test("web preserves disabled, readonly and invalid server fields", async ({
  page,
}) => {
  await page.goto("/cases/text-field/web?probe=states");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  await expect(
    page.getByRole("textbox", { name: "Disabled field" })
  ).toBeDisabled();
  await expect(
    page.getByRole("textbox", { name: "Readonly field" })
  ).toHaveAttribute("readonly", "");
  await expect(
    page.getByRole("textbox", { name: "Invalid field" })
  ).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Invalid value")).toBeVisible();
  const equivalence = await page.evaluate(() =>
    window.textFieldFixture.equivalence()
  );
  expect(equivalence.failures).toEqual([]);
  expect(await page.evaluate(() => window.textFieldFixture.keepsInputs())).toBe(
    true
  );
});
