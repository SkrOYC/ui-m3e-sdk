import { expect, test } from "@playwright/test";
import {
  buttonMarkup,
  iconButtonMarkup,
  renderAheadOfTime,
  renderButton,
  renderIconButton,
} from "@ui-m3e-sdk/web/server";

import { mixedPilotCases } from "../fixtures/pilot-cases.js";
import { renderPilotDocument } from "../fixtures/pilot-document.js";
import { renderWebPilot } from "../fixtures/pilot-web.js";
import { frameworks } from "../fixtures/shared.js";

const pilot = "[data-button-pilot]";
const html = renderWebPilot(false);
const order = 'Update "draft" & publish';
const action = {
  attributes: { form: "pilot-form", name: "operation", value: order },
  label: ["Publish draft"],
  type: "submit",
} as const;
const reset = {
  attributes: { "aria-label": "Reset draft", form: "pilot-form" },
  icon: ["↺"],
  type: "reset",
} as const;
const disabled = {
  ...action,
  disabled: true,
  label: ["Unavailable submit"],
} as const;
const focusable = {
  ...disabled,
  focusableWhenDisabled: true,
  label: ["Focusable unavailable submit"],
} as const;

const forms = renderAheadOfTime([
  {
    tag: "form",
    attributes: { action: "/fixtures/buttons-web", id: "pilot-form" },
    children: [
      {
        tag: "label",
        children: [
          "Draft title",
          { tag: "input", attributes: { name: "title", value: "Draft" } },
        ],
      },
    ],
  },
  buttonMarkup(action),
  iconButtonMarkup(reset),
  buttonMarkup(disabled),
  buttonMarkup(focusable),
]);

const fixture = renderPilotDocument("web", html + forms);

test("one Foundation bridge operates both pilot families across the Launch Frameworks", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-mixed");
  await expect(page.locator(pilot)).toHaveAttribute("data-ready", "");
  const controls = page.locator(`${pilot} button[aria-pressed]`);
  await expect(controls).toHaveCount(6);
  await expect(
    page.locator(`${pilot} button[aria-pressed='true']`)
  ).toHaveCount(0);
  for (const framework of frameworks) {
    for (const { id } of mixedPilotCases[framework]) {
      // Exercise one action at a time on the shared page and bridge.
      // oxlint-disable-next-line no-await-in-loop
      await test.step(`${framework} ${id}`, async () => {
        const gate = await page.evaluate(
          async (entry) =>
            await window.mixedPilotOperability(entry.framework, entry.id),
          { framework, id }
        );
        expect(gate.failures, gate.name).toEqual([]);
        await expect(
          page.locator(`[data-pilot-framework="${framework}"] #${id}`)
        ).toHaveAttribute("aria-pressed", "true");
      });
    }
  }
  await expect(
    page.locator(`${pilot} button[aria-pressed='true']`)
  ).toHaveCount(6);
});

test("Button and Icon Button match across the Launch Frameworks", async ({
  browser,
  page,
}) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
  });
  try {
    const capture = async (framework: string) => {
      const candidate = await context.newPage();
      await candidate.goto(`/fixtures/buttons-${framework}`);
      const controls = candidate.locator(pilot);
      await expect(controls).toHaveAttribute("data-ready", "");
      const tree = await controls.ariaSnapshot();
      return await candidate.evaluate(
        ({ name, tree: accessibilityTree }) =>
          window.buttonPilot.paritySnapshot(name, accessibilityTree),
        { name: framework, tree }
      );
    };
    const [svelte, react, web] = await Promise.all([
      capture("svelte"),
      capture("react"),
      capture("web"),
    ]);
    await page.goto("/fixtures/buttons-svelte");
    await expect(page.locator(pilot)).toHaveAttribute("data-ready", "");
    const gate = await page.evaluate(
      (pilots) => window.buttonPilot.parity(pilots),
      [svelte, react, web]
    );
    expect(gate.failures, gate.name).toEqual([]);
  } finally {
    await context.close();
  }
});

test("Web ahead-of-time markup preserves prepaint styles, nodes, and native forms", async ({
  browser,
  page,
}) => {
  expect(
    renderAheadOfTime([buttonMarkup(action), iconButtonMarkup(reset)])
  ).toBe(renderButton(action) + renderIconButton(reset));
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
  });
  try {
    const url = "/fixtures/buttons-web-aot";
    const before = await context.newPage();
    await before.route("**/fixtures/buttons-web-aot", async (route) => {
      await route.fulfill({ body: fixture, contentType: "text/html" });
    });
    await page.route("**/fixtures/buttons-web-aot", async (route) => {
      await route.fulfill({ body: fixture, contentType: "text/html" });
    });
    await before.goto(url);
    await page.goto(url);
    const early = before.locator(pilot);
    const activated = page.locator(pilot);
    await expect(early).not.toHaveAttribute("data-ready");
    await expect(activated).toHaveAttribute("data-ready", "");
    expect(await page.evaluate(() => window.buttonPilot.keepsNodes())).toBe(
      true
    );
    const markup = await early.innerHTML();
    const gate = await page.evaluate(
      (source) => window.buttonPilot.equivalence(source),
      markup
    );
    expect(gate.failures, gate.name).toEqual([]);
    expect(await activated.ariaSnapshot()).toBe(await early.ariaSnapshot());
    await Promise.all(
      [
        "#primary-action",
        "#primary-icon",
        "#toggle-outlined-large-on",
        "#icon-toggle-tonal-small",
      ].map(async (selector) => {
        const styles = async (candidate: typeof page) =>
          await candidate.locator(selector).evaluate((control) => {
            const surface = control.firstElementChild;
            if (surface === null) {
              throw new TypeError("Missing surface.");
            }
            const bounds = control.getBoundingClientRect();
            const { backgroundColor, borderStartStartRadius } =
              getComputedStyle(surface);
            return {
              backgroundColor,
              borderStartStartRadius,
              bounds: [bounds.x, bounds.y, bounds.width, bounds.height],
            };
          });
        const [activatedStyle, serverStyle] = await Promise.all([
          styles(page),
          styles(before),
        ]);
        expect(activatedStyle).toEqual(serverStyle);
      })
    );
    await Promise.all(
      [before, page].map(async (candidate) => {
        const input = candidate.getByRole("textbox", { name: "Draft title" });
        await input.fill("Edited draft");
        await candidate.getByRole("button", { name: "Reset draft" }).click();
        await expect(input).toHaveValue("Draft");
        const native = candidate.getByRole("button", {
          name: "Unavailable submit",
          exact: true,
        });
        await expect(native).toBeDisabled();
        await expect(native).not.toHaveAttribute("aria-disabled");
        const reachable = candidate.getByRole("button", {
          name: "Focusable unavailable submit",
        });
        await expect(reachable).toHaveAttribute("aria-disabled", "true");
        await reachable.focus();
        await expect(reachable).toBeFocused();
        await reachable.press("Enter");
        expect(new URL(candidate.url()).pathname).toBe(url);
        const submit = candidate.locator(
          "#pilot-form ~ ui-m3e-button button[type='submit']:enabled"
        );
        await submit.click();
        await candidate.waitForURL(/\/fixtures\/buttons-web\?/u);
        expect(new URL(candidate.url()).searchParams.get("operation")).toBe(
          order
        );
      })
    );
  } finally {
    await context.close();
  }
});

test("a native control composed from public Building Blocks passes its release gates", async ({
  page,
  browser,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
  });
  try {
    const server = await context.newPage();
    await server.goto("/fixtures/blocks");
    const markup = await server.locator("main").innerHTML();
    await page.goto("/fixtures/blocks");
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const control = page.getByRole("button", { name: "Remember preference" });
    await control.focus();
    await page.keyboard.down("Space");
    await expect(control).toHaveAttribute("data-ui-m3e-pressed", "");
    await expect(control).toHaveCSS("--blocks-feedback", "0.1");
    await page.keyboard.up("Space");
    await expect(control).toHaveAttribute("aria-pressed", "true");
    await expect(control).not.toHaveAttribute("data-ui-m3e-pressed");
    await control.press("Enter");
    await expect(control).toHaveAttribute("aria-pressed", "false");
    for (const gate of await page.evaluate(
      async (source) => [
        window.blocksSpecimen.equivalence(source),
        window.blocksSpecimen.touchTarget(),
        await window.blocksSpecimen.accessibility(),
        await window.blocksSpecimen.reducedMotion(),
      ],
      markup
    )) {
      expect(gate.failures, gate.name).toEqual([]);
    }
  } finally {
    await context.close();
  }
});

test("Web adapts bare light DOM inserted after registration", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator(pilot)).toHaveAttribute("data-ready", "");
  const markup =
    renderButton({
      attributes: { id: "late-action" },
      label: ["Late action"],
    }) +
    renderIconButton({
      attributes: { "aria-label": "Late toggle", id: "late-toggle" },
      icon: ["+"],
      pressed: false,
      toggle: true,
    });
  const keptControls = await page.evaluate((source) => {
    const template = document.createElement("template");
    template.innerHTML = source;
    const controls = [...template.content.querySelectorAll("button")];
    for (const control of controls) {
      delete control.dataset.slot;
      control.removeAttribute("aria-pressed");
    }
    const container = document.createElement("div");
    container.id = "late-controls";
    container.append(template.content);
    document.body.append(container);
    return controls.every(
      (control) => container.querySelector(`#${control.id}`) === control
    );
  }, markup);
  expect(keptControls).toBe(true);
  const gate = await page
    .locator("#late-controls")
    .evaluate(
      (root, source) => window.buttonPilot.equivalence(source, root),
      markup
    );
  expect(gate.failures, gate.name).toEqual([]);
  const lateAction = page.getByRole("button", { name: "Late action" });
  await lateAction.focus();
  await page.keyboard.down("Space");
  await expect(lateAction).toHaveAttribute("data-ui-m3e-pressed", "");
  await page.keyboard.up("Space");
  await expect(lateAction).not.toHaveAttribute("data-ui-m3e-pressed");

  const lateToggle = page.getByRole("button", { name: "Late toggle" });
  await lateToggle.click();
  await expect(lateToggle).toHaveAttribute("aria-pressed", "false");
  await page.locator("#late-controls ui-m3e-icon-button").evaluate((host) => {
    host.setAttribute("pressed", "true");
  });
  await expect(lateToggle).toHaveAttribute("aria-pressed", "true");
});
