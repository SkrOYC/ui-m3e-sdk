import assert from "node:assert/strict";
import { once } from "node:events";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import nodePath from "node:path";

import { chromium } from "@playwright/test";

import type { PackedSet } from "./archive.ts";
import { object, parseObject, readText, run } from "./shared.ts";

const managers = ["npm", "pnpm", "yarn", "bun"] as const;
type Manager = (typeof managers)[number];

const installArgs: Record<Manager, readonly string[]> = {
  bun: ["install", "--ignore-scripts"],
  npm: [
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--strict-peer-deps",
  ],
  pnpm: [
    "install",
    "--ignore-workspace",
    "--ignore-scripts",
    "--strict-peer-dependencies",
    "--no-frozen-lockfile",
  ],
  yarn: ["install"],
};

const install = (
  scratch: string,
  packed: PackedSet,
  manager: Manager
): string => {
  const consumer = nodePath.join(scratch, manager);
  mkdirSync(consumer);
  writeFileSync(
    nodePath.join(consumer, "package.json"),
    JSON.stringify({
      name: "packed-consumer",
      private: true,
      type: "module",
      dependencies: {
        ...packed.peers,
        ...Object.fromEntries(
          Object.entries(packed.tarballs).map(([name, path]) => [
            name,
            `file:${nodePath.relative(consumer, path)}`,
          ])
        ),
      },
    })
  );
  copyFileSync(
    new URL("installed.ts", import.meta.url),
    nodePath.join(consumer, "installed.ts")
  );
  copyFileSync(
    new URL("shared.ts", import.meta.url),
    nodePath.join(consumer, "shared.ts")
  );

  if (manager === "yarn") {
    writeFileSync(nodePath.join(consumer, "yarn.lock"), "");
    writeFileSync(
      nodePath.join(consumer, ".yarnrc.yml"),
      [
        "nodeLinker: pnp",
        "pnpEnableEsmLoader: true",
        "enableGlobalCache: false",
        "enableImmutableInstalls: false",
        "enableScripts: false",
        "",
      ].join("\n")
    );
  }

  process.stdout.write(`\nVerifying a fresh ${manager} consumer\n`);
  const args = [...installArgs[manager]];
  if (manager === "pnpm") {
    args.push("--store-dir", nodePath.join(scratch, "pnpm-store"));
  }
  run(manager, args, consumer, {
    env: {
      BUN_INSTALL_CACHE_DIR: nodePath.join(scratch, "bun-cache"),
      npm_config_cache: nodePath.join(scratch, "npm-cache"),
      YARN_GLOBAL_FOLDER: nodePath.join(scratch, "yarn-global"),
    },
  });

  const probe = ["--experimental-import-meta-resolve", "installed.ts"];
  if (manager === "yarn") {
    run("yarn", ["node", ...probe], consumer);
  } else {
    run(process.execPath, probe, consumer);
  }
  return consumer;
};

// The public catalog can survive tree shaking. Only the reporter adds this detail.
const marker = "seenBy";

const verifyBundles = (npmConsumer: string, bunConsumer: string): void => {
  const fixture = new URL("fixtures/", import.meta.url);
  cpSync(fixture, npmConsumer, { recursive: true });
  const scope = nodePath.join(npmConsumer, "node_modules", "@ui-m3e-sdk");
  cpSync(nodePath.join(scope, "core"), nodePath.join(scope, "core-duplicate"), {
    recursive: true,
  });
  const smoke = nodePath.join(npmConsumer, "smoke.ts");
  writeFileSync(
    smoke,
    `import "@ui-m3e-sdk/core-duplicate/diagnostics";\n${readText(smoke)}`
  );
  const vite = nodePath.join(npmConsumer, "node_modules/vite/bin/vite.js");
  for (const mode of ["development", "production"]) {
    const outDir = `vite-${mode}`;
    run(process.execPath, [vite, "build", "--outDir", outDir], npmConsumer, {
      env: { NODE_ENV: mode },
    });
    const assets = nodePath.join(npmConsumer, outDir, "assets");
    const scripts = readdirSync(assets).filter((file) => file.endsWith(".js"));
    assert.ok(scripts.length > 0, `${mode} Vite build produced no scripts`);
    const hasReport = scripts.some((file) =>
      readText(nodePath.join(assets, file)).includes(marker)
    );
    assert.equal(
      hasReport,
      mode === "development",
      `Vite ${mode}: unexpected presence of the development reporter`
    );
  }

  copyFileSync(
    new URL("diagnostics.ts", fixture),
    nodePath.join(bunConsumer, "diagnostics.ts")
  );
  for (const mode of ["development", "production"]) {
    const output = `bun-${mode}.js`;
    const args = [
      "build",
      "diagnostics.ts",
      "--target=browser",
      `--outfile=${output}`,
    ];
    if (mode === "production") {
      args.push("--production");
    }
    run("bun", args, bunConsumer, { env: { NODE_ENV: mode } });
    assert.equal(
      readText(nodePath.join(bunConsumer, output)).includes(marker),
      mode === "development",
      `Bun ${mode}: unexpected presence of the development reporter`
    );
  }
  process.stdout.write(
    "Vite and Bun production bundles omit the report found in their development controls.\n"
  );
};

const contentTypes = new Map([
  [".css", "text/css"],
  [".html", "text/html"],
  [".js", "text/javascript"],
]);

const smokeTest = async (
  consumer: string,
  mode: "development" | "production"
): Promise<void> => {
  const output = nodePath.join(consumer, `vite-${mode}`);
  const server = createServer((request, response) => {
    const name = request.url === "/" ? "/index.html" : (request.url ?? "");
    const file = nodePath.resolve(output, `.${name}`);
    const type = contentTypes.get(nodePath.extname(file));
    if (!file.startsWith(`${output}${nodePath.sep}`) || type === undefined) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = readText(file);
      response.writeHead(200, { "Content-Type": type }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address !== null && typeof address === "object");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      const diagnostics: string[] = [];
      const choices: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.text().includes("rejected-")) {
          errors.push("A rejected attribute value was logged.");
        }
        const id = /^\[(?<id>[\w.-]+)\]/u.exec(message.text())?.groups?.id;
        if (id !== undefined) {
          if (id === "component.unknown-option-value") {
            choices.push(message.text().split("Details: ").at(-1) ?? "");
          } else {
            diagnostics.push(id);
          }
        }
      });
      const response = await page.goto(`http://127.0.0.1:${address.port}/`);
      assert.ok(
        response?.ok() === true,
        "The packed consumer page did not load"
      );
      const html = page.locator("html[data-results]");
      await html
        .waitFor({ state: "attached", timeout: 10_000 })
        .catch((error: unknown) => {
          throw new Error(
            `The packed consumer did not finish: ${errors.join("; ")}`,
            { cause: error }
          );
        });
      const encoded = await html.getAttribute("data-results");
      assert.ok(encoded !== null);
      const results: unknown = JSON.parse(encoded);
      const selectors = [
        "ui-menu[data-variant=vibrant][data-motion=animated]",
        "ui-m3e-button button[disabled][type=button][data-variant=filled][data-shape=round][data-size=large]",
        "ui-m3e-icon-button button[data-width=uniform][data-size=small][data-variant=standard]",
        "ui-m3e-card [data-variant=filled]",
        "ui-m3e-switch[icons] button[data-icons=none]",
        "ui-m3e-text-field [data-variant=filled]",
        "ui-dialog[data-form=basic]",
      ];
      await Promise.all(
        selectors.map(async (selector) => {
          await page
            .locator(selector)
            .waitFor({ state: "attached", timeout: 5000 });
        })
      );
      const card = page.locator("ui-m3e-card");
      await card.evaluate((host) => {
        host.setAttribute("variant", "outlined");
      });
      await card
        .locator("[data-variant=outlined]")
        .waitFor({ state: "attached", timeout: 5000 });
      await card.evaluate((host) => {
        host.setAttribute("variant", "rejected-variant");
      });
      await card
        .locator("[data-variant=filled]")
        .waitFor({ state: "attached", timeout: 5000 });
      assert.deepEqual(
        choices.toSorted(),
        mode === "development"
          ? [
              "component: button, option: shape",
              "component: button, option: variant",
              "component: card, option: variant",
              "component: card, option: variant",
              "component: dialog, option: form",
              "component: icon-button, option: size",
              "component: icon-button, option: width",
              "component: menu, option: motion",
              "component: menu, option: variant",
              "component: menu, option: variant",
              "component: switch, option: icons",
              "component: text-field, option: variant",
            ]
          : []
      );
      const beforeUpdate = choices.length;
      const menu = page.locator("ui-m3e-menu");
      await menu.evaluate((host) => {
        host.setAttribute("motion", "instant");
      });
      await menu
        .locator("ui-menu[data-variant=vibrant][data-motion=instant]")
        .waitFor({ state: "attached", timeout: 5000 });
      await menu.evaluate((host) => {
        host.setAttribute("variant", "rejected-variant");
        host.setAttribute("motion", "rejected-motion");
      });
      await menu
        .locator("ui-menu[data-variant=standard][data-motion=animated]")
        .waitFor({ state: "attached", timeout: 5000 });
      assert.deepEqual(
        choices.slice(beforeUpdate),
        mode === "development"
          ? [
              "component: menu, option: variant",
              "component: menu, option: motion",
            ]
          : []
      );
      assert.ok(Array.isArray(results));
      const beforePreparation = choices.length;
      await page.evaluate(() => {
        document.dispatchEvent(new Event("prepare-controls"));
      });
      const preparedSelectors = [
        "ui-button button[type=submit][name=action][value=save][data-variant=filled][data-toggle=false]",
        "ui-m3e-card > div[data-variant=filled][data-clickable=false]",
        'ui-m3e-card[variant=outlined] > a[href="/summary"][data-clickable=true]',
        'ui-m3e-loading-indicator:not([contained])[data-ui-m3e-contained=false][aria-valuenow="0.5"]',
        "ui-m3e-loading-indicator[contained][data-ui-m3e-contained=true]",
        "nav[data-ui-m3e-layout=adaptive][data-ui-m3e-bar-height=standard][data-ui-m3e-medium-form=rail][data-ui-m3e-indicator-width=content][data-ui-m3e-rail-alignment=start][data-ui-m3e-rail-width=standard] button[aria-current=page]",
      ];
      await Promise.all(
        preparedSelectors.map(async (selector) => {
          await page
            .locator("#prepared")
            .locator(selector)
            .waitFor({ state: "attached", timeout: 5000 });
        })
      );
      assert.deepEqual(
        choices.slice(beforePreparation).toSorted(),
        mode === "development"
          ? [
              "component: button, option: toggle",
              "component: button, option: variant",
              "component: card, option: clickable",
              "component: card, option: variant",
              "component: loading-indicator, option: contained",
              "component: navigation, option: barHeight",
              "component: navigation, option: indicatorWidth",
              "component: navigation, option: layout",
              "component: navigation, option: mediumForm",
              "component: navigation, option: railAlignment",
              "component: navigation, option: railWidth",
            ]
          : []
      );
      assert.deepEqual(
        results.map((result) => object(result).name),
        ["accessibility", "theme-contrast", "agent-operability"]
      );
      for (const result of results) {
        assert.equal(object(result).pass, true, JSON.stringify(result));
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(
        diagnostics.toSorted(),
        mode === "development"
          ? ["library-core.duplicate-copy", "symbol.load-failure"]
          : []
      );
      const scheme = await page
        .locator("main")
        .evaluate((region) => getComputedStyle(region).colorScheme);
      assert.equal(scheme, "light", "The packed stylesheet was omitted");
      const contrast = await html.getAttribute("data-failing-theme");
      assert.ok(contrast !== null, "Missing the failing Theme report");
      assert.deepEqual(parseObject(contrast), {
        failure: {
          background: "#345678",
          contrastLevel: "standard",
          foreground: "#345678",
          minimumRatio: 4.5,
          pair: {
            background: "primary",
            basis: "primary content",
            foreground: "on-primary",
            kind: "text",
            minimumRatio: 4.5,
          },
          ratio: 1,
          scheme: "light",
        },
        pairsChecked: 91,
        passes: false,
        values: ["#345678", "#345678"],
      });
      const symbolReport = await html.getAttribute("data-report");
      assert.ok(symbolReport !== null);
      if (mode === "development") {
        assert.match(symbolReport, /^\[symbol\.load-failure\]/u);
      } else {
        assert.equal(symbolReport, "", "The production page emitted a report");
      }
      assert.equal(
        await page
          .getByRole("switch", { name: "Notifications" })
          .getAttribute("aria-checked"),
        "true"
      );
    } finally {
      await browser.close();
    }
  } finally {
    const closed = server[Symbol.asyncDispose]();
    server.closeAllConnections();
    await closed;
  }
  process.stdout.write(
    `Packed Vite ${mode} consumer passed accessibility, structured Theme contrast, diagnostic and agent checks in Chromium.\n`
  );
};

export const verifyConsumers = async (
  scratch: string,
  packed: PackedSet
): Promise<void> => {
  const consumers = new Map(
    managers.map((manager) => [manager, install(scratch, packed, manager)])
  );
  const npmConsumer = consumers.get("npm");
  const bunConsumer = consumers.get("bun");
  assert.ok(npmConsumer !== undefined && bunConsumer !== undefined);
  verifyBundles(npmConsumer, bunConsumer);
  await smokeTest(npmConsumer, "development");
  await smokeTest(npmConsumer, "production");
};
