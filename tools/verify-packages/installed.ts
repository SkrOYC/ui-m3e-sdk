import assert from "node:assert/strict";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";

import {
  adapters,
  families,
  object,
  packageNames,
  parseObject,
  readText,
  scope,
} from "./shared.ts";

const library = `${scope}/core`;
const foundation = "@ui-sdk/core";
const identityPackages = [library, foundation] as const;

const packageCopies = (name: string): string[] => {
  if (process.versions.pnp !== undefined) {
    const require = createRequire(import.meta.url);
    const api = object(require("pnpapi"));
    const { getAllLocators, getPackageInformation, resolveVirtual } = api;
    assert.ok(
      typeof getAllLocators === "function" &&
        typeof getPackageInformation === "function" &&
        typeof resolveVirtual === "function",
      "Yarn PnP did not expose its install graph"
    );
    const locators: unknown = Reflect.apply(getAllLocators, api, []);
    assert.ok(
      Array.isArray(locators),
      "Yarn PnP did not return package locators"
    );
    const locations = new Set<string>();
    for (const locator of locators) {
      if (object(locator).name === name) {
        const { packageLocation } = object(
          Reflect.apply(getPackageInformation, api, [locator])
        );
        assert.ok(
          typeof packageLocation === "string",
          `${name}: missing Yarn PnP package location`
        );
        const physical: unknown = Reflect.apply(resolveVirtual, api, [
          packageLocation,
        ]);
        assert.ok(
          physical === null || typeof physical === "string",
          `${name}: invalid Yarn PnP package location`
        );
        locations.add(physical ?? packageLocation);
      }
    }
    return [...locations];
  }

  const copies = new Set<string>();
  const pending = [nodePath.join(process.cwd(), "node_modules")];
  while (pending.length > 0) {
    const directory = pending.pop();
    assert.ok(directory !== undefined);
    const candidate = nodePath.join(directory, name, "package.json");
    if (
      nodePath.basename(directory) === "node_modules" &&
      existsSync(candidate)
    ) {
      assert.equal(
        parseObject(readText(candidate)).name,
        name,
        `${candidate}: incorrect package identity`
      );
      copies.add(realpathSync(nodePath.join(directory, name)));
    }
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        pending.push(nodePath.join(directory, entry.name));
      }
    }
  }
  return [...copies];
};

const resolveEntry = (specifier: string, issuer?: string): string => {
  const url = import.meta.resolve(specifier, issuer);
  const resolvedPath = fileURLToPath(url);
  const local = nodePath.relative(process.cwd(), resolvedPath);
  assert.ok(
    local !== ".." &&
      !local.startsWith(`..${nodePath.sep}`) &&
      !nodePath.isAbsolute(local) &&
      existsSync(resolvedPath),
    `${specifier} from ${issuer ?? "consumer"}: missing installed file ${resolvedPath}`
  );
  return url;
};

const importFrom = async (
  specifier: string,
  issuer?: string
): Promise<Record<string, unknown>> =>
  object(await import(resolveEntry(specifier, issuer)));

for (const name of identityPackages) {
  const copies = packageCopies(name);
  assert.equal(
    copies.length,
    1,
    `${name}: expected one installed package, found ${copies.length}\n${copies.join("\n")}`
  );
  process.stdout.write(
    `${name} installed once at ${nodePath.relative(process.cwd(), copies[0])}\n`
  );
}

const theme = `${library}/theme`;
const agent = `${foundation}/agent`;
const libraryModule = await importFrom(theme);
const foundationModule = await importFrom(agent);
assert.equal(typeof libraryModule.createTheme, "function");
assert.equal(typeof foundationModule.createAgent, "function");

await Promise.all(
  packageNames.map(async (name) => {
    const issuer = resolveEntry(
      name === "web" ? `${scope}/web/server` : `${scope}/${name}`
    );
    assert.strictEqual(
      await importFrom(theme, issuer),
      libraryModule,
      `${name} resolved another ${library} from ${issuer}`
    );
  })
);

await Promise.all(
  adapters.map(async (adapter) => {
    const adapterAgent = `@ui-sdk/${adapter}/agent`;
    const foundationIssuer = resolveEntry(adapterAgent);
    assert.strictEqual(
      await importFrom(agent, foundationIssuer),
      foundationModule,
      `${adapterAgent} resolved another ${foundation} from ${foundationIssuer}`
    );
    const adapterModule = await importFrom(adapterAgent);
    assert.strictEqual(
      adapterModule.createAgent,
      foundationModule.createAgent,
      `${adapterAgent} loaded a different Foundation agent`
    );

    await Promise.all(
      families.map(async (family) => {
        const issuer = resolveEntry(`${scope}/${adapter}/${family}`);
        assert.strictEqual(
          await importFrom(theme, issuer),
          libraryModule,
          `${issuer} resolved another ${library}`
        );
        assert.strictEqual(
          await importFrom(agent, issuer),
          foundationModule,
          `${issuer} resolved another ${foundation}`
        );
        assert.equal(
          resolveEntry(adapterAgent, issuer),
          foundationIssuer,
          `${issuer} resolved another ${adapterAgent}`
        );
      })
    );
  })
);

const [react, web, symbols, testing] = await Promise.all([
  importFrom(`${scope}/react/button`),
  importFrom(`${scope}/web/server`),
  importFrom(`${scope}/symbols`),
  importFrom(`${scope}/testing`),
]);
assert.equal(typeof react.Button, "function");
assert.equal(typeof web.renderSwitch, "function");
assert.equal(typeof symbols.scanSymbolNames, "function");
assert.equal(typeof testing.checkAccessibility, "function");

process.stdout.write(
  `${adapters.length * families.length} adapter entries resolved; Core and Foundation modules share identity across consumers.\n`
);
