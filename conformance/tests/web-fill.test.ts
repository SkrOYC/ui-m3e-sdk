/* oxlint-disable no-await-in-loop, promise/avoid-new */
import { createServer } from "node:http";
import type { ServerResponse } from "node:http";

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
    const style = document.createElement("style");
    style.textContent = '[data-ui-m3e="button-label"] { display: contents; }';
    document.head.append(style);
    const styled = window.buttonPilot.paritySnapshot(
      "styled",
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
      styledParts: styled.parts.filter((part) =>
        part.attributes.some(
          ([name, value]) => name === "data-ui-m3e" && value === "button-label"
        )
      ).length,
      originalParts: before.parts.filter((part) =>
        part.attributes.some(
          ([name, value]) => name === "data-ui-m3e" && value === "button-label"
        )
      ).length,
      styledFailures: window.buttonPilot.parity([before, styled]).failures,
      failures: window.buttonPilot.parity([before, after]).failures,
    };
  }, tree);
  expect(result.wrappers).toEqual([]);
  expect(result.nativeParts).toBeGreaterThan(0);
  expect(result.originalParts).toBeGreaterThan(0);
  expect(result.styledParts).toBe(result.originalParts);
  expect(result.styledFailures).toEqual([]);
  expect(result.failures).toContain("after differs from before in its Parts.");
});

test("streamed prepared and bare controls wait for parsing to finish", async ({
  page,
}) => {
  let response: ServerResponse | undefined;
  const server = createServer((_request, reply) => {
    response = reply;
    reply.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    reply.write(
      `<html><head><script>import("http://127.0.0.1:4173/fixtures/pilot-web-client.ts").then(m => m.setupWebPilot(document.documentElement)).then(() => window.registered = true).catch(error => window.registrationError = String(error))</script></head><body><!--${" ".repeat(4096)}-->`
    );
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new TypeError("Missing stream address");
    }
    await page.goto(`http://127.0.0.1:${address.port}`, {
      waitUntil: "commit",
    });
    await page.waitForFunction(
      () =>
        Reflect.get(window, "registered") === true ||
        Reflect.get(window, "registrationError") !== undefined,
      undefined,
      { polling: 100 }
    );
    expect(
      await page.evaluate(() => {
        const error: unknown = Reflect.get(window, "registrationError");
        return typeof error === "string" ? error : null;
      })
    ).toBeNull();
    const prepared = [
      renderButton({ label: ["Streamed prepared"] }),
      renderIconButton({
        attributes: { "aria-label": "Streamed icon" },
        icon: ["+"],
      }),
    ];
    for (const [index, source] of prepared.entries()) {
      const boundary = source.indexOf(">");
      response?.write(
        `${source.slice(0, boundary + 1)}<!--${" ".repeat(4096)}-->`
      );
      await expect
        .poll(
          async () =>
            await page.locator("ui-m3e-button, ui-m3e-icon-button").count()
        )
        .toBe(index + 1);
      await page.waitForTimeout(100);
      expect(
        await page
          .locator("ui-m3e-button, ui-m3e-icon-button")
          .last()
          .locator("button")
          .count()
      ).toBe(0);
      response?.write(source.slice(boundary + 1));
    }
    response?.write(
      `<ui-m3e-button id="bare-stream"><!--${" ".repeat(4096)}-->`
    );
    await expect(page.locator("#bare-stream")).toHaveCount(1);
    await page.waitForTimeout(100);
    response?.write(
      `Bare stream</ui-m3e-button><ui-m3e-icon-button id="bare-icon-stream" aria-label="Bare icon stream"><!--${" ".repeat(4096)}-->`
    );
    await expect(page.locator("#bare-icon-stream")).toHaveCount(1);
    await page.waitForTimeout(100);
    response?.end(
      `★</ui-m3e-icon-button><script>window.streamNodes = [...document.querySelectorAll("ui-m3e-button button, ui-m3e-icon-button button")]</script></body></html>`
    );
    await page.waitForLoadState("load");
    await expect(page.getByRole("button", { name: "Bare stream" })).toHaveCount(
      1
    );
    await expect(
      page.getByRole("button", { name: "Bare icon stream" })
    ).toHaveCount(1);
    expect(
      await page
        .locator("ui-m3e-button button, ui-m3e-icon-button button")
        .count()
    ).toBe(4);
    expect(
      await page.evaluate(() => {
        const nodes: unknown = Reflect.get(window, "streamNodes");
        const controls = [
          ...document.querySelectorAll(
            "ui-m3e-button button, ui-m3e-icon-button button"
          ),
        ];
        return (
          Array.isArray(nodes) &&
          nodes.length === 2 &&
          nodes.every((node, index) => node === controls[index])
        );
      })
    ).toBe(true);
  } finally {
    response?.end();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }
});

test("mounted disabled state updates both families and protects form actions", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "state-form";
    form.innerHTML = `<input value="initial"><ui-m3e-button type="submit">Live submit</ui-m3e-button><ui-m3e-icon-button type="reset" aria-label="Live reset">↺</ui-m3e-icon-button>`;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.dataset.submits = String(Number(form.dataset.submits ?? 0) + 1);
    });
    form.addEventListener("reset", () => {
      form.dataset.resets = String(Number(form.dataset.resets ?? 0) + 1);
    });
    document.body.append(form);
  });
  const form = page.locator("#state-form");
  const input = form.locator("input");
  const submit = page.getByRole("button", { name: "Live submit" });
  const reset = page.getByRole("button", { name: "Live reset" });
  await expect(submit).toHaveAttribute("type", "submit");
  await expect(reset).toHaveAttribute("type", "reset");
  await page.evaluate(() =>
    Reflect.set(window, "stateControls", [
      ...document.querySelectorAll("#state-form button"),
    ])
  );
  await form
    .locator("ui-m3e-button, ui-m3e-icon-button")
    .evaluateAll((hosts) => {
      for (const host of hosts) {
        host.setAttribute("focusable-when-disabled", "");
        host.setAttribute("disabled", "");
        host.querySelector("button")?.click();
      }
    });
  await expect(submit).toHaveAttribute("aria-disabled", "true");
  await expect(reset).toHaveAttribute("aria-disabled", "true");
  await expect(submit).toHaveAttribute("type", "button");
  await expect(reset).toHaveAttribute("type", "button");
  await input.fill("edited");
  await submit.click({ force: true });
  await reset.click({ force: true });
  const agent = await page.evaluate(async () => {
    const gates = await import("../fixtures/pilot-gates-client.js");
    return await gates.agentPress("Live submit");
  });
  expect(agent.ok).toBe(false);
  const iconAgent = await page.evaluate(async () => {
    const gates = await import("../fixtures/pilot-gates-client.js");
    return await gates.agentPress("Live reset");
  });
  expect(iconAgent.ok).toBe(false);
  await expect(input).toHaveValue("edited");
  await expect(form).not.toHaveAttribute("data-submits");
  await expect(form).not.toHaveAttribute("data-resets");
  await form
    .locator("ui-m3e-button, ui-m3e-icon-button")
    .evaluateAll((hosts) => {
      for (const host of hosts) {
        host.removeAttribute("focusable-when-disabled");
      }
    });
  await expect(submit).toBeDisabled();
  await expect(reset).toBeDisabled();
  await form
    .locator("ui-m3e-button, ui-m3e-icon-button")
    .evaluateAll((hosts) => {
      for (const host of hosts) {
        host.setAttribute("disabled", "false");
      }
    });
  await expect(submit).toBeEnabled();
  await expect(reset).toBeEnabled();
  await form
    .locator("ui-m3e-button, ui-m3e-icon-button")
    .evaluateAll((hosts) => {
      for (const host of hosts) {
        host.removeAttribute("disabled");
      }
    });
  await expect(submit).toBeEnabled();
  await expect(reset).toBeEnabled();
  await expect(submit).toHaveAttribute("type", "submit");
  await expect(reset).toHaveAttribute("type", "reset");
  await submit.click();
  await reset.click();
  await expect(form).toHaveAttribute("data-submits", "1");
  await expect(form).toHaveAttribute("data-resets", "1");
  await expect(input).toHaveValue("initial");
  await form.locator("ui-m3e-button").evaluate((host) => {
    host.setAttribute("focusable-when-disabled", "");
    host.setAttribute("disabled", "");
    host.remove();
    host.removeAttribute("disabled");
    document.querySelector("#state-form")?.append(host);
  });
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAttribute("type", "submit");
  expect(
    await page.evaluate(() => {
      const original: unknown = Reflect.get(window, "stateControls");
      const current = [...document.querySelectorAll("#state-form button")];
      return (
        Array.isArray(original) &&
        original.length === current.length &&
        original.every(
          (node: unknown) => node instanceof Element && current.includes(node)
        )
      );
    })
  ).toBe(true);
});

test("prepared disabled action options can be removed from their hosts", async ({
  page,
}) => {
  const markup = [
    renderButton({
      disabled: true,
      focusableWhenDisabled: true,
      label: ["Prepared submit"],
      type: "submit",
    }),
    renderIconButton({
      attributes: { "aria-label": "Prepared reset" },
      disabled: true,
      focusableWhenDisabled: true,
      icon: ["↺"],
      type: "reset",
    }),
  ].join("");
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate((source) => {
    document.body.insertAdjacentHTML("beforeend", source);
  }, markup);
  const hosts = page.locator("ui-m3e-button, ui-m3e-icon-button").filter({
    has: page.getByRole("button", { name: /Prepared (?:submit|reset)/u }),
  });
  await expect(hosts).toHaveCount(2);
  await hosts.evaluateAll((elements) => {
    for (const host of elements) {
      host.removeAttribute("disabled");
    }
  });
  await expect(
    page.getByRole("button", { name: "Prepared submit" })
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Prepared reset" })
  ).toBeEnabled();
});

test("enabling a bare toggle cannot steal the form's implicit submit", async ({
  page,
}) => {
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "toggle-form";
    form.innerHTML =
      '<input><ui-m3e-button toggle disabled type="submit">Bare toggle</ui-m3e-button><button type="submit">Actual submit</button>';
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.dataset.submits = String(Number(form.dataset.submits ?? 0) + 1);
    });
    document.body.append(form);
  });
  const toggle = page.getByRole("button", { name: "Bare toggle" });
  await expect(toggle).toBeDisabled();
  await page.locator("#toggle-form ui-m3e-button").evaluate((host) => {
    host.removeAttribute("disabled");
  });
  await expect(toggle).toHaveAttribute("type", "button");
  await page.locator("#toggle-form input").press("Enter");
  await expect(page.locator("#toggle-form")).toHaveAttribute(
    "data-submits",
    "1"
  );
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

{
  const cases = ["text", "icon"].flatMap((family) =>
    ["action", "toggle"].flatMap((kind) =>
      ["prepared", "bare"].map((source) => ({
        family,
        kind,
        source,
        name: `${source} ${family} ${kind}`,
      }))
    )
  );
  const prepared = cases
    .filter(({ source }) => source === "prepared")
    .map(({ family, kind, name }) => {
      const options = {
        attributes: { "aria-label": name },
        disabled: true,
        focusableWhenDisabled: family === "icon",
        pressed: kind === "toggle" ? true : undefined,
        toggle: kind === "toggle",
        type: "submit" as const,
      };
      return family === "text"
        ? renderButton({ ...options, label: [name] })
        : renderIconButton({ ...options, icon: ["+"] });
    })
    .join("");
  const bare = cases
    .filter(({ source }) => source === "bare")
    .map(({ family, kind, name }) => {
      const tag = family === "text" ? "ui-m3e-button" : "ui-m3e-icon-button";
      return `<${tag} aria-label="${name}" disabled ${family === "icon" ? "focusable-when-disabled" : ""} ${kind === "toggle" ? 'toggle pressed="true"' : ""} type="submit">${name}</${tag}>`;
    })
    .join("");
  for (const { family, kind, source, name } of cases) {
    test(`disabled transitions preserve action types and controlled toggle state for ${source} ${family} ${kind}`, async ({
      page,
    }) => {
      await page.goto("/fixtures/buttons-web");
      await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
        "data-ready",
        ""
      );
      await page.evaluate((markup) => {
        document.body.insertAdjacentHTML("beforeend", markup);
      }, prepared + bare);
      const control = page.getByRole("button", { name, exact: true });
      const host = control.locator("xpath=../..");
      await expect(control).toBeDisabled();
      await expect(control).toHaveAttribute(
        "type",
        family === "icon" || kind === "toggle" ? "button" : "submit"
      );
      if (kind === "toggle") {
        await expect(control).toHaveAttribute("aria-pressed", "true");
      }
      await control.evaluate((element) =>
        Reflect.set(element, "originalControl", element)
      );
      await host.evaluate((element) => {
        element.setAttribute("focusable-when-disabled", "");
      });
      await expect(control).toHaveAttribute("aria-disabled", "true");
      await expect(control).toHaveAttribute("type", "button");
      await host.evaluate((element) => {
        element.removeAttribute("focusable-when-disabled");
      });
      await expect(control).toBeDisabled();
      await expect(control).toHaveAttribute(
        "type",
        kind === "toggle" ? "button" : "submit"
      );
      await host.evaluate((element) => {
        element.removeAttribute("disabled");
      });
      await expect(control).toBeEnabled();
      await expect(control).toHaveAttribute(
        "type",
        kind === "toggle" ? "button" : "submit"
      );
      if (kind === "toggle") {
        await control.click();
        await expect(control).toHaveAttribute("aria-pressed", "true");
        await host.evaluate((element) => {
          element.setAttribute("pressed", "false");
        });
        await expect(control).toHaveAttribute("aria-pressed", "false");
      }
      await host.evaluate((element) => {
        element.setAttribute("focusable-when-disabled", "");
        element.setAttribute("disabled", "");
      });
      await expect(control).toHaveAttribute("aria-disabled", "true");
      await expect(control).toHaveAttribute("type", "button");
      await control.click({ force: true });
      if (kind === "toggle") {
        await expect(control).toHaveAttribute("aria-pressed", "false");
      }
      await host.evaluate((element) => {
        element.removeAttribute("disabled");
      });
      await expect(control).toBeEnabled();
      await expect(control).toHaveAttribute(
        "type",
        kind === "toggle" ? "button" : "submit"
      );
      expect(
        await control.evaluate(
          (element) => Reflect.get(element, "originalControl") === element
        )
      ).toBe(true);
    });
  }
}

test("prepared hosts retain option removals made before registration", async ({
  page,
}) => {
  const markup = [
    renderButton({
      disabled: true,
      focusableWhenDisabled: true,
      label: ["Early submit"],
      type: "submit",
    }),
    renderButton({
      disabled: true,
      focusableWhenDisabled: true,
      label: ["Early text toggle"],
      toggle: true,
      type: "submit",
    }),
    renderIconButton({
      attributes: { "aria-label": "Early reset" },
      disabled: true,
      focusableWhenDisabled: true,
      icon: ["+"],
      type: "reset",
    }),
    renderIconButton({
      attributes: { "aria-label": "Early icon toggle" },
      disabled: true,
      focusableWhenDisabled: true,
      icon: ["+"],
      toggle: true,
      type: "submit",
    }),
  ];
  await page.addInitScript((sources) => {
    if (
      customElements.get("ui-m3e-button") ||
      customElements.get("ui-m3e-icon-button")
    ) {
      throw new Error("Controls were registered before the test setup");
    }
    const hosts = sources.flatMap((source) =>
      [
        ["disabled"],
        ["focusable-when-disabled"],
        ["disabled", "focusable-when-disabled"],
      ].map((removed) => {
        const template = document.createElement("template");
        template.innerHTML = source;
        const host = template.content.firstElementChild;
        if (!(host instanceof HTMLElement)) {
          throw new TypeError("Missing host");
        }
        for (const name of removed) {
          host.removeAttribute(name);
        }
        Reflect.set(host, "originalControl", host.querySelector("button"));
        return host;
      })
    );
    Reflect.set(window, "earlyOptionHosts", hosts);
  }, markup);
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const hosts: unknown = Reflect.get(window, "earlyOptionHosts");
    if (
      !Array.isArray(hosts) ||
      !hosts.every((host) => host instanceof HTMLElement)
    ) {
      throw new TypeError("Missing hosts");
    }
    for (const host of hosts) {
      document.body.append(host);
    }
  });
  const expected = Array.from({ length: 12 }, (_, index) => {
    const option = index % 3;
    let actionType = "button";
    if (index < 3) {
      actionType = "submit";
    } else if (index >= 6 && index < 9) {
      actionType = "reset";
    }
    return {
      disabled: option === 1,
      focusable: option === 0,
      foundationDisabled: option === 1,
      foundationFocusable: option === 0,
      nativeDisabled: option === 1,
      type: actionType,
      kept: true,
    };
  });
  await expect
    .poll(
      async () =>
        await page.evaluate(() => {
          const hosts: unknown = Reflect.get(window, "earlyOptionHosts");
          if (
            !Array.isArray(hosts) ||
            !hosts.every((host) => host instanceof HTMLElement)
          ) {
            throw new TypeError("Missing hosts");
          }
          return hosts.map((host) => {
            const foundation = host.firstElementChild;
            const control = host.querySelector("button");
            if (
              !(foundation instanceof HTMLElement) ||
              !(control instanceof HTMLButtonElement)
            ) {
              throw new TypeError("Missing prepared control");
            }
            return {
              disabled: host.hasAttribute("disabled"),
              focusable: host.hasAttribute("focusable-when-disabled"),
              foundationDisabled: foundation.hasAttribute("disabled"),
              foundationFocusable: foundation.hasAttribute(
                "focusable-when-disabled"
              ),
              nativeDisabled: control.disabled,
              type: control.type,
              kept: Reflect.get(host, "originalControl") === control,
            };
          });
        })
    )
    .toEqual(expected);
});

test("prepared inner-only disabled options are adopted by the host", async ({
  page,
}) => {
  const markup = [
    renderButton({
      disabled: true,
      focusableWhenDisabled: true,
      label: ["Legacy text"],
      type: "submit",
    }),
    renderIconButton({
      attributes: { "aria-label": "Legacy icon" },
      disabled: true,
      focusableWhenDisabled: true,
      icon: ["+"],
      toggle: true,
      pressed: false,
    }),
  ]
    .map((source) =>
      source
        .replace(' data-ui-m3e-prepared=""', "")
        .replace(
          /^(?<host><ui-m3e-[^>]+) disabled="" focusable-when-disabled=""/u,
          "$<host>"
        )
    )
    .join("");
  await page.goto("/fixtures/buttons-web");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate((source) => {
    document.body.insertAdjacentHTML("beforeend", source);
  }, markup);
  for (const name of ["Legacy text", "Legacy icon"]) {
    const control = page.getByRole("button", { name });
    const host = control.locator("xpath=../..");
    await expect(host).toHaveAttribute("disabled", "");
    await expect(host).toHaveAttribute("focusable-when-disabled", "");
    await expect(control).toHaveAttribute("aria-disabled", "true");
    await host.evaluate((element) => {
      element.removeAttribute("focusable-when-disabled");
    });
    await expect(control).toBeDisabled();
    await host.evaluate((element) => {
      element.removeAttribute("disabled");
    });
    await expect(control).toBeEnabled();
    await expect(control).toHaveAttribute(
      "type",
      name === "Legacy text" ? "submit" : "button"
    );
  }
});
