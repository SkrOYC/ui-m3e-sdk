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
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { families, openFamily } from "./family-pictures.js";
import { authoredDescription } from "./fields.js";

const [textField] = families;
const query = "?probe=ssr-states";

const nativeReferences = async (input: Locator) =>
  await input.evaluate((control: HTMLInputElement) => {
    const descriptions =
      control.getAttribute("aria-describedby")?.match(/\S+/gu) ?? [];
    return {
      dangling: descriptions.filter(
        (id) => document.querySelector(`#${CSS.escape(id)}`) === null
      ),
      descriptions,
      labels: [...(control.labels ?? [])].map((label) => ({
        for: label.htmlFor,
        part: label.dataset.uiM3e,
      })),
    };
  });

const expectStateReferences = async (page: Page): Promise<void> => {
  const invalid = page.getByRole("textbox", { name: "State name" });
  const note = page.getByRole("textbox", { name: "Optional note" });
  const error = page.locator('[data-ui-m3e="text-field-error-text"]').filter({
    hasText: "Enter a state name.",
  });
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(invalid).toHaveAttribute("required", "");
  await expect(error).toBeVisible();
  await expect(error).toHaveText("Enter a state name.");
  await expect
    .soft(error)
    .toHaveAttribute("data-required", "", { timeout: 500 });
  await expect(invalid).toHaveAccessibleDescription(/Enter a state name\./u);
  await expect(note).toHaveAccessibleDescription("");

  const [invalidLinks, noteLinks, errorId] = await Promise.all([
    nativeReferences(invalid),
    nativeReferences(note),
    error.getAttribute("id"),
  ]);
  expect(invalidLinks.labels).toEqual([
    { for: "state-name", part: "text-field-label" },
  ]);
  expect(invalidLinks.dangling).toEqual([]);
  expect(invalidLinks.descriptions).toContain(errorId);
  expect(noteLinks.labels).toEqual([
    { for: "optional-note", part: "text-field-label" },
  ]);
  expect.soft(noteLinks.descriptions).toEqual([]);
  expect.soft(noteLinks.dangling).toEqual([]);
};

const expectAuthoredReferences = async (page: Page): Promise<void> => {
  const note = page.getByRole("textbox", { name: "Authored note only" });
  const invalid = page.getByRole("textbox", { name: "Authored invalid name" });
  const error = page.locator('[data-ui-m3e="text-field-error-text"]').filter({
    hasText: "Enter the registered name.",
  });

  await expect(note).toHaveAttribute("id", /\S/u);
  await expect(note).toHaveAccessibleDescription(authoredDescription.text);
  await expect(invalid).toHaveAccessibleDescription(
    /Use the name shown on your record\./u
  );
  await expect(invalid).toHaveAccessibleDescription(
    /Enter the registered name\./u
  );
  await expect(error).toBeVisible();

  const [noteLinks, invalidLinks, noteId, errorId] = await Promise.all([
    nativeReferences(note),
    nativeReferences(invalid),
    note.getAttribute("id"),
    error.getAttribute("id"),
  ]);
  expect(noteLinks.labels).toEqual([{ for: noteId, part: "text-field-label" }]);
  expect(noteLinks.descriptions).toEqual([authoredDescription.id]);
  expect(noteLinks.dangling).toEqual([]);
  expect(invalidLinks.labels).toEqual([
    { for: "authored-invalid", part: "text-field-label" },
  ]);
  expect(invalidLinks.descriptions).toHaveLength(2);
  expect(invalidLinks.descriptions).toContain(authoredDescription.id);
  expect(invalidLinks.descriptions).toContain(errorId);
  expect(invalidLinks.dangling).toEqual([]);
};

for (const framework of frameworks) {
  test(`Text Field ${framework} preserves text areas and descriptions on activation`, async ({
    browser,
    page,
  }, testInfo) => {
    const { baseURL, locale, timezoneId, viewport } = testInfo.project.use;
    const beforeContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      locale,
      timezoneId,
      viewport,
    });
    try {
      const before = await beforeContext.newPage();
      const expressive = "?probe=expressive";
      await Promise.all([
        before.goto(`/cases/text-field/${framework}${expressive}`),
        openFamily(page, textField, framework, expressive),
      ]);
      const controls = [before, page].map((view) =>
        view.getByRole("textbox", { name: "Notes outlined" })
      );
      await Promise.all(
        controls.map(async (control) => {
          await expect(control).toHaveValue(/^First line\nSecond line/u);
          await expect(control).toHaveAttribute("rows", "3");
          await expect(control).toHaveAccessibleDescription(
            /Character count \d+ \/ 300/u
          );
        })
      );
      expect(
        await page.evaluate(() => window.textFieldFixture.keepsInputs())
      ).toBe(true);
    } finally {
      await beforeContext.close();
    }
  });

  test(`Text Field ${framework} preserves the explicitly selected server locale on activation`, async ({
    browser,
    page,
  }, testInfo) => {
    const { baseURL, locale, timezoneId, viewport } = testInfo.project.use;
    const beforeContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      locale,
      timezoneId,
      viewport,
    });
    try {
      const before = await beforeContext.newPage();
      const localeQuery = "?probe=server-locale";
      await Promise.all([
        before.goto(`/cases/text-field/${framework}${localeQuery}`),
        openFamily(page, textField, framework, localeQuery),
      ]);
      const count = '[data-ui-m3e="text-field-count"]';
      await expect(before.locator(count).first()).toHaveText("٣ / ١٬٢٠٠");
      await expect(page.locator(count).first()).toHaveText("٣ / ١٬٢٠٠");
      const markup = await before.locator(textField.ready).innerHTML();
      const result = await page
        .locator(textField.ready)
        .evaluate(async (element, serverMarkup) => {
          const { serverEquivalence } =
            await import("./family-parity-client.js");
          return serverEquivalence(serverMarkup, element);
        }, markup);
      expect(result.failures, result.name).toEqual([]);
      expect(await page.locator("main").ariaSnapshot()).toBe(
        await before.locator("main").ariaSnapshot()
      );
    } finally {
      await beforeContext.close();
    }
  });

  test(`Text Field ${framework} preserves initial invalid and undescribed SSR states`, async ({
    browser,
    page,
  }, testInfo) => {
    const { baseURL, locale, timezoneId, viewport } = testInfo.project.use;
    const beforeContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      locale,
      timezoneId,
      viewport,
    });
    try {
      const before = await beforeContext.newPage();
      const [response] = await Promise.all([
        before.goto(`/cases/text-field/${framework}${query}`),
        openFamily(page, textField, framework, query),
      ]);
      expect(response?.ok()).toBe(true);
      const source = before.locator(textField.ready);
      await expect(source).not.toHaveAttribute("data-ready");
      const markup = await source.innerHTML();
      const result = await page
        .locator(textField.ready)
        .evaluate(async (element, serverMarkup) => {
          const { serverEquivalence } =
            await import("./family-parity-client.js");
          return serverEquivalence(serverMarkup, element);
        }, markup);
      expect.soft(result.failures, result.name).toEqual([]);
      await Promise.all([
        expectStateReferences(before),
        expectStateReferences(page),
      ]);
      await Promise.all([
        expectAuthoredReferences(before),
        expectAuthoredReferences(page),
      ]);
      const earlyTree = await before.locator("main").ariaSnapshot();
      expect(await page.locator("main").ariaSnapshot()).toBe(earlyTree);
    } finally {
      await beforeContext.close();
    }
  });

  if (framework !== "web") {
    test(`Text Field ${framework} displays native validation when error text is omitted`, async ({
      page,
    }) => {
      await openFamily(page, textField, framework, query);
      await page.getByRole("textbox", { name: "State name" }).fill("Ready");
      await page
        .getByRole("textbox", { name: "Authored invalid name" })
        .fill("Ready");

      const input = page.getByRole("textbox", { name: "Native validation" });
      const message = await input.evaluate(
        (element: HTMLInputElement) => element.validationMessage
      );
      expect(message).not.toBe("");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(input).toBeFocused();
      await expect(input).toHaveAttribute("aria-invalid", "true");

      const field = page
        .locator('[data-ui-m3e="text-field"]')
        .filter({ has: input });
      const error = field.locator('[data-ui-m3e="text-field-error-text"]');
      await expect(error).toBeVisible();
      await expect(error).toHaveText(message);
      await expect(input).toHaveAccessibleDescription(message);
      const [links, errorId] = await Promise.all([
        nativeReferences(input),
        error.getAttribute("id"),
      ]);
      expect(links.descriptions).toContain(errorId);
      expect(links.dangling).toEqual([]);
    });
  }
}
