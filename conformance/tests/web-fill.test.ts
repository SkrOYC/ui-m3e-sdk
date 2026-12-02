import { expect, test } from "@playwright/test";
import { renderButton, renderIconButton } from "@ui-m3e-sdk/web/server";

test("bare controls fill in and preserve authored nodes and native behavior", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "fill-form";
    form.addEventListener("submit", (event) => {
      event.preventDefault();
    });
    const action = document.createElement("ui-m3e-button");
    action.setAttribute("type", "submit");
    action.setAttribute("name", "operation");
    action.setAttribute("value", "publish");
    action.setAttribute(
      "onclick",
      "this.dataset.clickCount = String(Number(this.dataset.clickCount || 0) + 1)"
    );
    const label = document.createElement("strong");
    label.textContent = "Bare publish";
    action.append(label);
    const icon = document.createElement("ui-m3e-icon-button");
    icon.setAttribute("aria-label", "Bare favorite");
    icon.setAttribute("toggle", "");
    const glyph = document.createElement("i");
    glyph.textContent = "★";
    icon.append(glyph);
    form.append(action, icon);
    document.body.append(form);
    Reflect.set(window, "bareNodes", { action, label, icon, glyph });
  });
  const action = page.getByRole("button", { name: "Bare publish" });
  const icon = page.getByRole("button", { name: "Bare favorite" });
  await expect(action).toHaveAttribute("type", "submit");
  await expect(icon).toHaveAttribute("aria-pressed", "false");
  const kept = await page.evaluate(() => {
    const nodes: unknown = Reflect.get(window, "bareNodes");
    if (typeof nodes !== "object" || nodes === null) {
      throw new TypeError("Missing nodes");
    }
    const actionNode: unknown = Reflect.get(nodes, "action");
    const label: unknown = Reflect.get(nodes, "label");
    const iconNode: unknown = Reflect.get(nodes, "icon");
    const glyph: unknown = Reflect.get(nodes, "glyph");
    return (
      actionNode instanceof Node &&
      label instanceof Node &&
      iconNode instanceof Node &&
      glyph instanceof Node &&
      actionNode.contains(label) &&
      iconNode.contains(glyph)
    );
  });
  expect(kept).toBe(true);
  await icon.click();
  await expect(icon).toHaveAttribute("aria-pressed", "true");
  const submitted = await action.evaluate((button) => {
    const form = button.closest("form");
    if (form === null || !(button instanceof HTMLButtonElement)) {
      throw new TypeError("Missing form control");
    }
    return new FormData(form, button).get("operation");
  });
  expect(submitted).toBe("publish");
  expect(
    await page.evaluate(async () => await window.buttonPilot.bareAgent())
  ).toBe(true);
  await expect(
    page.locator("ui-m3e-button:has-text('Bare publish')")
  ).toHaveAttribute("data-click-count", "1");
  await expect(icon).toHaveAttribute("aria-pressed", "false");
});

test("prepared controls adopt original nodes and pre-upgrade pressed state without events", async ({
  page,
}) => {
  const markup = [
    renderButton({
      label: ["Prepared text"],
      toggle: true,
      defaultPressed: false,
    }),
    renderIconButton({
      attributes: { "aria-label": "Prepared icon" },
      icon: ["+"],
      toggle: true,
      defaultPressed: false,
    }),
  ];
  await page.addInitScript((sources) => {
    const hosts = sources.map((source) => {
      const template = document.createElement("template");
      template.innerHTML = source;
      const host = template.content.firstElementChild;
      if (!(host instanceof HTMLElement)) {
        throw new TypeError("Missing host");
      }
      Reflect.set(host, "pressed", true);
      return host;
    });
    Reflect.set(window, "preparedHosts", hosts);
  }, markup);
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  const result = await page.evaluate(() => {
    const hosts: unknown = Reflect.get(window, "preparedHosts");
    if (
      !Array.isArray(hosts) ||
      !hosts.every((host) => host instanceof HTMLElement)
    ) {
      throw new TypeError("Missing hosts");
    }
    const original = hosts.map((host) => host.querySelector("button"));
    let changes = 0;
    const onChange = (): void => {
      changes += 1;
    };
    for (const host of hosts) {
      host.addEventListener("pressedchange", onChange);
      document.body.append(host);
    }
    return {
      changes,
      kept: hosts.every(
        (host, index) => host.querySelector("button") === original[index]
      ),
    };
  });
  expect(result).toEqual({ changes: 0, kept: true });
  await Promise.all(
    ["Prepared text", "Prepared icon"].map(async (name) => {
      const control = page.getByRole("button", { name });
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await control.click();
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await control.locator("xpath=../..").evaluate((host) => {
        host.remove();
        document.body.append(host);
      });
      await expect(page.getByRole("button", { name })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
    })
  );
});

test("typed server options override case-insensitive optional attributes", async ({
  page,
}) => {
  const markup = [
    renderButton({
      attributes: { DISABLED: "", TYPE: "reset", TITLE: "Text title" },
      disabled: false,
      label: ["Typed text"],
      type: "submit",
    }),
    renderIconButton({
      attributes: { DISABLED: "", TYPE: "reset", "ARIA-LABEL": "Typed icon" },
      disabled: false,
      icon: ["+"],
      type: "submit",
    }),
  ].join("");
  await page.goto("/fixtures/buttons-web");
  await page.evaluate((source) => {
    document.body.insertAdjacentHTML("beforeend", source);
  }, markup);
  await Promise.all(
    ["Typed text", "Typed icon"].map(async (name) => {
      const control = page.getByRole("button", { name });
      await expect(control).toBeEnabled();
      await expect(control).toHaveAttribute("type", "submit");
    })
  );
  await expect(
    page.getByRole("button", { name: "Typed text" })
  ).toHaveAttribute("title", "Text title");
});

test("pressed attributes and detached property writes initialize and reconnect both families", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const hosts = ["ui-m3e-button", "ui-m3e-icon-button"].map((tag, index) => {
      const host = document.createElement(tag);
      host.setAttribute("toggle", "");
      host.setAttribute("pressed", "true");
      host.setAttribute("aria-label", `Pre-upgrade ${index}`);
      host.textContent = index === 0 ? "Text" : "+";
      return host;
    });
    Reflect.set(window, "attributeHosts", hosts);
  });
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const hosts: unknown = Reflect.get(window, "attributeHosts");
    if (
      !Array.isArray(hosts) ||
      !hosts.every((host) => host instanceof HTMLElement)
    ) {
      throw new TypeError("Missing hosts");
    }
    const events: string[] = [];
    const onChange = (): void => {
      events.push("change");
    };
    for (const host of hosts) {
      host.addEventListener("pressedchange", onChange);
      document.body.append(host);
    }
    Reflect.set(window, "attributeEvents", events);
  });
  await Promise.all(
    ["Pre-upgrade 0", "Pre-upgrade 1"].map(async (name) => {
      const control = page.getByRole("button", { name });
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await control.evaluate((button) => {
        const host = button.parentElement?.parentElement;
        if (!(host instanceof HTMLElement)) {
          throw new TypeError("Missing host");
        }
        host.remove();
        Reflect.set(host, "pressed", false);
        document.body.append(host);
      });
      await expect(page.getByRole("button", { name })).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    })
  );
  expect(
    await page.evaluate(() => {
      const events: unknown = Reflect.get(window, "attributeEvents");
      return Array.isArray(events) ? events.length : -1;
    })
  ).toBe(0);
});

test("live parity excludes display wrappers and detects changed Parts", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-web");
  const pilot = page.locator("[data-button-pilot]");
  await expect(pilot).toHaveAttribute("data-ready", "");
  const tree = await pilot.ariaSnapshot();
  const result = await page.evaluate((accessibilityTree) => {
    const before = window.buttonPilot.paritySnapshot(
      "before",
      accessibilityTree
    );
    const surface = document.querySelector('[data-ui-m3e="button-surface"]');
    if (!(surface instanceof HTMLElement)) {
      throw new TypeError("Missing surface");
    }
    surface.dataset.panelProbe = "changed";
    const after = window.buttonPilot.paritySnapshot("after", accessibilityTree);
    return {
      wrappers: before.parts.filter((part) => part.tag.startsWith("ui-")),
      nativeParts: before.parts.filter((part) => part.tag === "button").length,
      failures: window.buttonPilot.parity([before, after]).failures,
    };
  }, tree);
  expect(result.wrappers).toEqual([]);
  expect(result.nativeParts).toBeGreaterThan(0);
  expect(result.failures).toContain("after differs from before in its Parts.");
});
