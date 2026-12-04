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

test("web prepared host reflects initial form attributes and required visuals", async ({
  page,
}) => {
  const response = await page.request.get(
    "/cases/text-field/web?probe=host-attributes"
  );
  const html = await response.text();
  await page.goto("/cases/text-field/web?probe=host-attributes");
  const serverState = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source ?? "", "text/html");
    const host = doc.querySelector("ui-m3e-text-field");
    return [
      host?.hasAttribute("disabled"),
      host?.hasAttribute("required"),
      host?.getAttribute("name"),
    ];
  }, html);
  expect(serverState).toEqual([true, true, "account"]);
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  expect(
    await page.evaluate(() => window.textFieldFixture.keepsRequiredMarks())
  ).toBe(true);
  const host = page.locator("ui-m3e-text-field");
  const input = host.locator("input");
  const original = await input.elementHandle();
  const mark = host.locator('[data-ui-m3e="text-field-required-mark"]');
  const legend = host.locator('[data-ui-m3e="text-field-outline-gap"]');
  await expect(mark).toBeVisible();
  await expect(mark).toHaveAttribute("aria-hidden", "true");
  await expect(input).toHaveAccessibleName("Account");
  await expect(legend).toHaveText("Account *");
  const states = await host.evaluate((element) => {
    const control = element.querySelector("input");
    if (control === null || control.form === null) {
      throw new Error("Missing native form control.");
    }
    const { form } = control;
    const read = () => ({
      disabled: control.disabled,
      required: control.required,
      missing: control.validity.valueMissing,
      valid: form.checkValidity(),
      submitted: new FormData(form).has("account"),
    });
    const initial = read();
    element.removeAttribute("disabled");
    const enabled = read();
    element.removeAttribute("required");
    const optional = read();
    element.removeAttribute("name");
    return { initial, enabled, optional, unnamed: read() };
  });
  expect(states).toEqual({
    initial: {
      disabled: true,
      required: true,
      missing: false,
      valid: true,
      submitted: false,
    },
    enabled: {
      disabled: false,
      required: true,
      missing: true,
      valid: false,
      submitted: true,
    },
    optional: {
      disabled: false,
      required: false,
      missing: false,
      valid: true,
      submitted: true,
    },
    unnamed: {
      disabled: false,
      required: false,
      missing: false,
      valid: true,
      submitted: false,
    },
  });
  await expect(mark).toHaveCount(0);
  await expect(legend).toHaveText("Account");
  await expect(input).toHaveAccessibleName("Account");
  await host.evaluate((element) => {
    element.setAttribute("required", "");
  });
  await expect(mark).toBeVisible();
  await expect(mark).toHaveAttribute("aria-hidden", "true");
  await expect(legend).toHaveText("Account *");
  await expect(input).toHaveAccessibleName("Account");
  expect(
    await input.evaluate((element, initial) => element === initial, original)
  ).toBe(true);
});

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

    await expect(filled).toHaveAccessibleDescription(
      /Shown on your profile\./u
    );
    await expect(outlined).toHaveAccessibleDescription(
      /Used for account messages\./u
    );
    await expect(filled).toHaveAttribute("required", "");
    await expect(
      page.locator('[data-ui-m3e="text-field-required-mark"]')
    ).toHaveCount(2);
    const announcements = page.getByRole("alert");
    await expect(announcements).toHaveCount(2);
    expect(await announcements.first().ariaSnapshot()).not.toContain(
      "Enter your display name."
    );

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
        await expect(announcements.filter({ has: error })).toHaveAttribute(
          "aria-atomic",
          "true"
        );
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
    await expect
      .poll(async () => await announcements.first().ariaSnapshot())
      .not.toContain("Enter your display name.");
    await expect(filled).toHaveAccessibleDescription(
      /Shown on your profile\./u
    );
    await expect(outlined).toHaveAccessibleDescription(
      /Used for account messages\./u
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

for (const probe of ["bare", "prepared"]) {
  test(`web changes native control types on a ${probe} field`, async ({
    page,
  }) => {
    await page.goto(
      `/cases/text-field/web${probe === "bare" ? "?probe=bare" : ""}`
    );
    await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
    const host = page.locator("ui-m3e-text-field").first();
    const count = host.locator('[data-ui-m3e="text-field-count"]');
    const label = probe === "bare" ? "Bare field" : "Display name";
    const input = host.locator("input");
    const originalLabel = await host
      .locator('[data-ui-m3e="text-field-label"]')
      .elementHandle();
    const adornments = await host
      .locator(
        '[data-ui-m3e="text-field-leading-icon"], [data-ui-m3e="text-field-trailing-icon"]'
      )
      .count();
    await host.evaluate((element) => {
      element.setAttribute("name", "transition");
      element.setAttribute("required", "");
      element.setAttribute("maxlength", "30");
      element.setAttribute("rows", "4");
    });
    await input.fill("edited");
    await host.evaluate((element) => {
      element.setAttribute("value", "reset value");
      element.setAttribute("type", "textarea");
    });
    const textarea = host.locator("textarea");
    await expect(textarea).toHaveValue("edited");
    await expect(textarea).toHaveAttribute("rows", "4");
    await expect(textarea).toHaveAccessibleName(label);
    await expect(count).toHaveText("6 / 30");
    await textarea.fill("password");
    await expect(count).toHaveText("8 / 30");
    await host.evaluate((element) => {
      element.setAttribute("type", "password");
    });
    await expect(input).toHaveAttribute("type", "password");
    await expect(input).toHaveValue("password");
    await expect(input).toHaveAccessibleName(label);
    await expect(count).toHaveText("8 / 30");
    expect(
      await host
        .locator('[data-ui-m3e="text-field-label"]')
        .evaluate((element, original) => element === original, originalLabel)
    ).toBe(true);
    await expect(
      host.locator(
        '[data-ui-m3e="text-field-leading-icon"], [data-ui-m3e="text-field-trailing-icon"]'
      )
    ).toHaveCount(adornments);
    expect(
      await input.evaluate((element: HTMLInputElement) => ({
        type: element.type,
        submitted: element.form && new FormData(element.form).get("transition"),
        valid: element.checkValidity(),
      }))
    ).toEqual({ type: "password", submitted: "password", valid: true });
    await input.fill("");
    expect(
      await input.evaluate(
        (element: HTMLInputElement) => element.validity.valueMissing
      )
    ).toBe(true);
    await page.getByRole("button", { name: "Reset profile" }).click();
    await expect(input).toHaveValue("reset value");
    await expect(count).toHaveText("11 / 30");
    await host.evaluate((element) => {
      element.setAttribute("type", "textarea");
      element.setAttribute("type", "email");
      element.removeAttribute("type");
    });
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveValue("reset value");
    await host.evaluate((element) => {
      element.setAttribute("value", "new default");
    });
    await expect(input).toHaveValue("new default");
    await input.fill("after transition");
    await expect(count).toHaveText("16 / 30");
    await page.getByRole("button", { name: "Reset profile" }).click();
    await expect(input).toHaveValue("new default");
    await expect(count).toHaveText("11 / 30");
  });

  test(`web reflects native form attributes on a ${probe} field`, async ({
    page,
  }) => {
    await page.goto(
      `/cases/text-field/web${probe === "bare" ? "?probe=bare" : ""}`
    );
    await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
    const host = page.locator("ui-m3e-text-field").first();
    const input = host.locator("input");
    const original = await input.elementHandle();
    await input.fill("");

    const requiredState = await host.evaluate((element) => {
      element.setAttribute("name", "changed-name");
      element.setAttribute("required", "");
      const control = element.querySelector("input");
      return {
        name: control?.name,
        required: control?.required,
        missing: control?.validity.valueMissing,
        valid: control?.form?.checkValidity(),
        submitted:
          control?.form && new FormData(control.form).get("changed-name"),
      };
    });
    expect(requiredState).toEqual({
      name: "changed-name",
      required: true,
      missing: true,
      valid: false,
      submitted: "",
    });
    await expect(input).toHaveAttribute("name", "changed-name");
    await expect(input).toHaveAttribute("required", "");
    expect(
      await input.evaluate(
        (element: HTMLInputElement) => element.validity.valueMissing
      )
    ).toBe(true);
    expect(
      await input.evaluate((element: HTMLInputElement) =>
        element.form?.checkValidity()
      )
    ).toBe(false);

    const disabledState = await host.evaluate((element) => {
      element.setAttribute("disabled", "");
      const control = element.querySelector("input");
      return {
        disabled: control?.disabled,
        valid: control?.form?.checkValidity(),
        submitted:
          control?.form && new FormData(control.form).has("changed-name"),
      };
    });
    expect(disabledState).toEqual({
      disabled: true,
      valid: true,
      submitted: false,
    });
    await expect(input).toBeDisabled();
    expect(
      await input.evaluate((element: HTMLInputElement) =>
        element.form?.checkValidity()
      )
    ).toBe(true);
    expect(
      await input.evaluate(
        (element: HTMLInputElement) =>
          element.form && new FormData(element.form).has("changed-name")
      )
    ).toBe(false);

    const enabledState = await host.evaluate((element) => {
      element.removeAttribute("disabled");
      element.removeAttribute("required");
      const control = element.querySelector("input");
      return {
        disabled: control?.disabled,
        required: control?.required,
        valid: control?.form?.checkValidity(),
        submitted:
          control?.form && new FormData(control.form).has("changed-name"),
      };
    });
    expect(enabledState).toEqual({
      disabled: false,
      required: false,
      valid: true,
      submitted: true,
    });
    await expect(input).toBeEnabled();
    await expect(input).not.toHaveAttribute("required");
    await input.fill("live value");
    expect(
      await input.evaluate(
        (element: HTMLInputElement) =>
          element.form && new FormData(element.form).get("changed-name")
      )
    ).toBe("live value");
    const removedName = await host.evaluate((element) => {
      element.removeAttribute("name");
      const control = element.querySelector("input");
      return {
        name: control?.name,
        submitted:
          control?.form && new FormData(control.form).has("changed-name"),
      };
    });
    expect(removedName).toEqual({ name: "", submitted: false });
    await expect(input).not.toHaveAttribute("name");
    expect(
      await input.evaluate(
        (element: HTMLInputElement) =>
          element.form && new FormData(element.form).has("changed-name")
      )
    ).toBe(false);
    expect(
      await input.evaluate((element, initial) => element === initial, original)
    ).toBe(true);
    await page.getByRole("button", { name: "Reset profile" }).click();
    await expect(input).toHaveValue(probe === "bare" ? "attribute" : "Ada");

    await input.fill("edited");
    await host.evaluate((element) => {
      element.setAttribute("value", "new default");
      element.setAttribute("readonly", "");
      element.setAttribute("pattern", "[a-z]+");
      element.setAttribute("minlength", "2");
      element.setAttribute("maxlength", "30");
      element.setAttribute("autocomplete", "off");
      element.setAttribute("form", "external");
      element.setAttribute("placeholder", "Example");
      element.setAttribute("type", "email");
    });
    await expect(input).toHaveValue("edited");
    await expect(host.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
      "6 / 30"
    );
    await Promise.all(
      Object.entries({
        autocomplete: "off",
        form: "external",
        maxlength: "30",
        minlength: "2",
        pattern: "[a-z]+",
        placeholder: "Example",
        readonly: "",
        type: "email",
      }).map(async ([attribute, value]) => {
        await expect(input).toHaveAttribute(attribute, value);
      })
    );
    await host.evaluate((element) => {
      for (const attribute of [
        "readonly",
        "pattern",
        "minlength",
        "maxlength",
        "autocomplete",
        "form",
        "placeholder",
        "type",
      ]) {
        element.removeAttribute(attribute);
      }
    });
    await expect(input).not.toHaveAttribute("readonly");
    await expect(input).not.toHaveAttribute("form");
    await expect(input).toHaveAttribute("type", "text");
    await expect(host.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
      "6"
    );
    await page.getByRole("button", { name: "Reset profile" }).click();
    await expect(input).toHaveValue("new default");
  });
}

test("web transitions an adopted textarea to a password and back", async ({
  page,
}) => {
  await page.goto("/cases/text-field/web?probe=expressive");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  const host = page
    .locator("ui-m3e-text-field")
    .filter({ has: page.locator("#filled-notes") });
  const textarea = host.locator("textarea");
  await expect(textarea).toHaveAccessibleName("Notes filled");
  await host.evaluate((element) => {
    element.setAttribute("type", "password");
  });
  const input = host.locator("input");
  await expect(input).toHaveValue(
    "First lineSecond lineThird lineFourth lineFifth line"
  );
  await host.evaluate((element) => {
    element.setAttribute("type", "textarea");
  });
  await expect(textarea).toHaveValue(
    "First lineSecond lineThird lineFourth lineFifth line"
  );
  await page.getByRole("button", { name: "Reset profile" }).click();
  await expect(textarea).toHaveValue(
    "First line\nSecond line\nThird line\nFourth line\nFifth line"
  );
  await textarea.fill("private");
  await host.evaluate((element) => {
    element.setAttribute("type", "password");
  });
  await expect(input).toHaveAttribute("type", "password");
  await expect(input).toHaveValue("private");
  await expect(input).toHaveAccessibleName("Notes filled");
  await expect(host.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
    "7 / 300"
  );
  await host.evaluate((element) => {
    element.setAttribute("type", "textarea");
  });
  await expect(textarea).toHaveValue("private");
  await page.getByRole("button", { name: "Reset profile" }).click();
  await expect(textarea).toHaveValue(
    "First line\nSecond line\nThird line\nFourth line\nFifth line"
  );
});

test("web keeps pending values across mounting and disconnected type changes", async ({
  page,
}) => {
  await page.goto("/cases/text-field/web?probe=bare");
  await expect(page.locator("#fields")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => {
    const host = document.createElement("ui-m3e-text-field");
    host.id = "dynamic-field";
    host.setAttribute("label", "Dynamic");
    host.setAttribute("name", "dynamic");
    host.setAttribute("show-character-count", "");
    host.value = "pending";
    host.setAttribute("type", "textarea");
    document.querySelector("form")?.append(host);
    host.setAttribute("type", "password");
    host.setAttribute("type", "textarea");
  });
  const host = page.locator("#dynamic-field");
  const textarea = host.locator("textarea");
  await expect(textarea).toHaveValue("pending");
  await expect(host.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
    "7"
  );
  await host.evaluate((element) => {
    element.remove();
    element.setAttribute("type", "password");
    document.querySelector("form")?.append(element);
  });
  const input = host.locator("input");
  await expect(input).toHaveAttribute("type", "password");
  await expect(input).toHaveValue("pending");
  await input.fill("after reconnect");
  await expect(host.locator('[data-ui-m3e="text-field-count"]')).toHaveText(
    "15"
  );
});
