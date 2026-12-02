import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { ReleaseGateName, ReleaseGateResult } from "@ui-m3e-sdk/testing";

import { fixtureLabel, frameworks } from "../fixtures/shared.js";
import type { Framework } from "../fixtures/shared.js";

const fixture = (page: Page, framework: Framework) =>
  page.locator(`[data-fixture="${framework}"]`);

const open = async (page: Page, path: string): Promise<void> => {
  const response = await page.goto(`/fixtures/${path}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator("[data-fixture]:not([data-ready])")).toHaveCount(0);
};

const gate = async (
  name: ReleaseGateName,
  run: () => Promise<ReleaseGateResult>,
  failure?: string
): Promise<void> => {
  await test.step(`${name} ${failure === undefined ? "passes" : "detects a failure"}`, async () => {
    const result = await run();
    expect(result.name).toBe(name);
    if (failure === undefined) {
      expect(result.failures).toEqual([]);
      expect(result.pass).toBe(true);
    } else {
      expect(result.pass).toBe(false);
      expect(result.failures.join("\n")).toContain(failure);
    }
  });
};

for (const framework of frameworks) {
  test(`${framework} fixture renders before script, activates, and passes page checks`, async ({
    browser,
    page,
  }) => {
    const noScript = await browser.newContext({ javaScriptEnabled: false });
    const errors: string[] = [];
    page.on("pageerror", (error) => {
      errors.push(error.message);
    });
    page.on("console", (message) => {
      if (message.type() === "error") {
        errors.push(message.text());
      }
    });
    try {
      const server = await noScript.newPage();
      const response = await server.goto(
        new URL(`/fixtures/${framework}`, test.info().project.use.baseURL).href
      );
      expect(response?.ok()).toBe(true);
      await expect(
        fixture(server, framework).getByRole("button", { name: fixtureLabel })
      ).toBeVisible();
      await expect(fixture(server, framework)).not.toHaveAttribute(
        "data-ready"
      );
      const serverMarkup = await fixture(server, framework).innerHTML();

      await open(page, framework);
      await gate(
        "server-equivalence",
        async () =>
          await page.evaluate(
            ({ name, markup }) => window.fixtureGates.equivalence(name, markup),
            { name: framework, markup: serverMarkup }
          )
      );
      await gate(
        "accessibility",
        async () =>
          await page.evaluate(
            async () => await window.fixtureGates.accessibility()
          )
      );
      await gate(
        "touch-target",
        async () =>
          await page.evaluate(
            (name) => window.fixtureGates.touchTarget(name),
            framework
          )
      );

      const control = fixture(page, framework).getByRole("button", {
        name: fixtureLabel,
      });
      await control.evaluate((element) => {
        element.setAttribute("aria-label", "Unexpected name");
      });

      await gate(
        "server-equivalence",
        async () =>
          await page.evaluate(
            ({ name, markup }) => window.fixtureGates.equivalence(name, markup),
            { name: framework, markup: serverMarkup }
          ),
        "Unexpected name"
      );
      await fixture(page, framework)
        .getByRole("button", { name: "Unexpected name" })
        .evaluate((element) => {
          element.removeAttribute("aria-label");
        });
      await control.press("Enter");
      await expect(control).toHaveAttribute("data-count", "1");
      expect(errors).toEqual([]);
    } finally {
      await noScript.close();
    }
  });
}

test("the mixed fixture compares Parts and accessibility trees", async ({
  page,
}) => {
  await open(page, "mixed");

  const readTrees = async () => ({
    react: await fixture(page, "react").ariaSnapshot(),
    svelte: await fixture(page, "svelte").ariaSnapshot(),
    web: await fixture(page, "web").ariaSnapshot(),
  });
  await gate(
    "parity",
    async () =>
      await page.evaluate(
        (trees) => window.fixtureGates.parity(trees),
        await readTrees()
      )
  );
  await fixture(page, "react")
    .getByRole("button")
    .evaluate((button) => {
      button.setAttribute("aria-label", "Different name");
    });
  await gate(
    "parity",
    async () =>
      await page.evaluate(
        (trees) => window.fixtureGates.parity(trees),
        await readTrees()
      ),
    "accessibility tree"
  );
});

test("accessibility, Theme contrast, target size, host styles and RTL detect broken fixtures", async ({
  page,
}) => {
  await open(page, "gates");
  await gate(
    "accessibility",
    async () =>
      await page.evaluate(async () => await window.fixtureGates.accessibility())
  );
  await gate(
    "theme-contrast",
    async () =>
      await page.evaluate(() => window.fixtureGates.themeContrast(false))
  );
  await gate(
    "theme-contrast",
    async () =>
      await page.evaluate(() => window.fixtureGates.themeContrast(true)),
    "on-primary on primary"
  );
  await gate(
    "host-style-isolation",
    async () =>
      await page.evaluate(() => window.fixtureGates.hostStyleIsolation(false))
  );
  await gate(
    "host-style-isolation",
    async () =>
      await page.evaluate(() => window.fixtureGates.hostStyleIsolation(true)),
    "font-weight changed"
  );
  await gate(
    "rtl",
    async () => await page.evaluate(() => window.fixtureGates.rtl())
  );

  await page.locator("#direction").evaluate((direction) => {
    direction.style.flexDirection = "row-reverse";
  });
  await gate(
    "rtl",
    async () => await page.evaluate(() => window.fixtureGates.rtl()),
    "to the right"
  );
  await page.addStyleTag({ content: ".specimen { pointer-events: none; }" });
  await gate(
    "touch-target",
    async () =>
      await page.evaluate(() => window.fixtureGates.touchTarget("web")),
    "does not receive input"
  );
  await open(page, "gates?broken");
  await gate(
    "accessibility",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.accessibility()
      ),
    "button-name"
  );
});

test("the application owns agent approval and can veto state changes", async ({
  page,
}) => {
  await open(page, "gates");
  await page.locator("ui-switch").evaluate((control) => {
    control.removeAttribute("aria-label");
  });
  await gate(
    "agent-operability",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.agentOperability()
      ),
    "exactly one"
  );
  await open(page, "gates");
  await gate(
    "agent-operability",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.agentOperability()
      )
  );

  await open(page, "gates");
  await gate(
    "agent-approval",
    async () =>
      await page.evaluate(async () => await window.fixtureGates.agentApproval())
  );

  await open(page, "gates");
  await page.locator("[data-agent-confirm]").evaluate((wrapper) => {
    delete wrapper.dataset.agentConfirm;
  });
  await gate(
    "agent-approval",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.agentApproval()
      ),
    "wrong confirmation prompt"
  );

  await open(page, "gates");
  await gate(
    "agent-veto",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.agentVeto(false)
      )
  );

  await open(page, "gates");
  await gate(
    "agent-veto",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.agentVeto(true)
      ),
    "despite the application veto"
  );
});

test("reduced motion preserves feedback and suppresses movement", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "gates");
  await gate(
    "reduced-motion",
    async () =>
      await page.evaluate(async () => await window.fixtureGates.reducedMotion())
  );

  await open(page, "gates");
  await page.locator("#feedback").evaluate((feedback) => {
    feedback.classList.add("broken");
  });
  await gate(
    "reduced-motion",
    async () =>
      await page.evaluate(
        async () => await window.fixtureGates.reducedMotion()
      ),
    "transform"
  );
});

test("forced colors keep the control distinguishable", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "gates");
  await gate(
    "forced-colors",
    async () => await page.evaluate(() => window.fixtureGates.forcedColors())
  );

  await page.locator("#feedback").evaluate((feedback) => {
    feedback.classList.add("broken");
  });
  await gate(
    "forced-colors",
    async () => await page.evaluate(() => window.fixtureGates.forcedColors()),
    "expected color"
  );
});
