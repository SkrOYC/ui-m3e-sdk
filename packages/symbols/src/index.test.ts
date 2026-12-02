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

import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { convert } from "fontverter";
import {
  Blob,
  Buffer as ShapingBuffer,
  Face,
  Font,
  Variation,
  shape,
} from "harfbuzzjs";
import { parse } from "opentype.js";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { scanSymbolNames } from "./index.js";
import type { materialSymbols as MaterialSymbols } from "./index.js";

const packageRoot = fileURLToPath(new URL("../", import.meta.url));
const names = [
  "arrow_back",
  "check",
  "close",
  "favorite",
  "home",
  "menu",
  "search",
  "settings",
];
const manual = ["arrow_back", "check"];
const cssName = "ui-m3e-symbols.css";
const fontName = "ui-m3e-symbols.woff2";

const html = `<!doctype html><html><head></head><body>
<button aria-label="Home"><span data-ui-m3e-symbol="home" aria-hidden="true"></span></button>
<ui-m3e-icon-button icon="close"></ui-m3e-icon-button>
<!-- <span data-ui-m3e-symbol="edit"></span> -->
</body></html>`;
const tsx = `
const dynamic = "delete";
<IconButton title="icon='edit'" icon={"favorite"} />;
<IconButton icon={dynamic} />;
<IconButton icon={"star" + dynamic} />;
<IconButton icon={<OtherIcon />} />;
<IconButton icon={\`search\`} />;
/* <IconButton icon="delete" /> */
`;
const svelte = `
<IconButton icon={'menu'} />
<span data-ui-m3e-symbol='settings' aria-hidden="true"></span>
<IconButton icon="brand_only" />
`;

const codePointRules =
  /:where\(\[data-ui-m3e-symbol="(?<name>[a-z0-9_]+)"\]\)::before \{\s+content: "\\(?<point>[0-9a-f]+)" \/ "";/gu;
const blankFontData = /data:font\/otf;base64,(?<base64>[a-z0-9+/=]+)/iu;

const entries = (css: string): Map<string, number> =>
  new Map(
    [...css.matchAll(codePointRules)].map((match) => [
      match[1],
      Number.parseInt(match[2], 16),
    ])
  );

const outlineAndFill = (
  font: Font,
  point: number
): readonly [number | undefined, number | undefined] => {
  const glyph = (fill: number): number | undefined => {
    font.setVariations([new Variation("FILL", fill)]);
    const text = new ShapingBuffer();
    text.addText(String.fromCodePoint(point));
    text.guessSegmentProperties();
    shape(font, text);
    return text.getGlyphInfos()[0]?.codepoint;
  };
  return [glyph(0), glyph(1)];
};

describe("symbols package", () => {
  let scratch: string;
  let app: string;
  let cli: string;
  let bundle: string;
  let materialSymbols: typeof MaterialSymbols;

  beforeAll(async () => {
    scratch = await mkdtemp(path.join(tmpdir(), "ui-m3e-symbols-"));
    app = path.join(scratch, "app");
    cli = path.join(scratch, "cli");
    bundle = path.join(scratch, "bundle");
    const tool = path.join(scratch, "tool");
    await mkdir(path.join(app, "src"), { recursive: true });
    await symlink(
      path.join(packageRoot, "node_modules"),
      path.join(scratch, "node_modules"),
      "junction"
    );
    await Promise.all([
      writeFile(path.join(app, "index.html"), html),
      writeFile(path.join(app, "src", "Component.tsx"), tsx),
      writeFile(path.join(app, "src", "Component.svelte"), svelte),
      writeFile(
        path.join(app, "src", "ignored.test.ts"),
        `<IconButton icon="delete" />`
      ),
    ]);
    execFileSync("pnpm", ["exec", "tsdown", "--out-dir", tool], {
      cwd: packageRoot,
    });
    // The generated entry has the same public exports as the typed source entry.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const builtEntry = (await import(
      // @vite-ignore
      pathToFileURL(path.join(tool, "index.js")).href
    )) as typeof import("./index.js");
    ({ materialSymbols } = builtEntry);
    execFileSync(process.execPath, [
      path.join(tool, "cli.js"),
      "--root",
      app,
      "--source",
      "index.html",
      "--source",
      "src",
      "--manual",
      manual[0],
      "--manual",
      manual[1],
      "--out-dir",
      cli,
    ]);
    await build({
      configFile: false,
      root: app,
      base: "./",
      logLevel: "silent",
      build: { outDir: bundle },
      plugins: [materialSymbols({ manual })],
    });
  }, 20_000);

  afterAll(async () => {
    await rm(scratch, { recursive: true, force: true });
  });

  it("scans literal markup and component icon values plus the manual list", async () => {
    await expect(scanSymbolNames({ root: app, manual })).resolves.toStrictEqual(
      names
    );
    await expect(
      scanSymbolNames({ root: app, manual: ["incorrect_symbol"] })
    ).rejects.toThrow("incorrect_symbol");
  });

  it("emits identical CLI and Vite assets and includes production CSS in the page", async () => {
    const [css, pluginCss, font, pluginFont, builtHtml] = await Promise.all([
      readFile(path.join(cli, cssName), "utf-8"),
      readFile(path.join(bundle, cssName), "utf-8"),
      readFile(path.join(cli, fontName)),
      readFile(path.join(bundle, fontName)),
      readFile(path.join(bundle, "index.html"), "utf-8"),
    ]);
    expect(pluginCss).toBe(css);
    expect(pluginFont.equals(font)).toBeTruthy();
    expect(builtHtml).toContain(`href="./${cssName}"`);
    expect(builtHtml).not.toContain("ui-m3e-symbols-dev");
    expect([...entries(css).keys()]).toStrictEqual(names);
  });

  it("keeps only the selected code points and both variable axes in a small WOFF2", async () => {
    const [css, font] = await Promise.all([
      readFile(path.join(cli, cssName), "utf-8"),
      readFile(path.join(cli, fontName)),
    ]);
    const subsetSfnt = await convert(font, "sfnt");
    const face = new Face(new Blob(Uint8Array.from(subsetSfnt).buffer));
    expect(font.length).toBeLessThan(4000);
    expect(font.toString("ascii", 0, 4)).toBe("wOF2");
    expect(Object.keys(face.getAxisInfos()).toSorted()).toStrictEqual([
      "FILL",
      "wght",
    ]);
    expect(face.getAxisInfos()).toMatchObject({
      FILL: { min: 0, max: 1, default: 0 },
      wght: { min: 100, max: 700, default: 400 },
    });
    expect([...face.collectUnicodes()]).toStrictEqual(
      [...entries(css).values()].toSorted((a, b) => a - b)
    );
  });

  it("retains the substitutions for the filled forms", async () => {
    const [css, font] = await Promise.all([
      readFile(path.join(cli, cssName), "utf-8"),
      readFile(path.join(cli, fontName)),
    ]);
    const subsetSfnt = await convert(font, "sfnt");
    const face = new Face(new Blob(Uint8Array.from(subsetSfnt).buffer));
    const fontInstances = new Font(face);
    const codePoints = entries(css);
    for (const name of ["favorite", "home", "settings"]) {
      const [outlined, filled] = outlineAndFill(
        fontInstances,
        codePoints.get(name) ?? 0
      );
      expect(outlined).toBeGreaterThan(0);
      expect(filled).toBeGreaterThan(0);
      expect(filled).not.toBe(outlined);
    }
  });

  it("maps every emitted code point to a blank one-em fallback glyph", async () => {
    const css = await readFile(path.join(cli, cssName), "utf-8");
    const blankData = blankFontData.exec(css)?.groups?.base64 ?? "";
    const blank = parse(
      Uint8Array.from(Buffer.from(blankData, "base64")).buffer
    );
    for (const point of entries(css).values()) {
      const glyph = blank.charToGlyph(String.fromCodePoint(point));
      expect(glyph.index).toBeGreaterThan(0);
      expect(glyph.advanceWidth).toBe(blank.unitsPerEm);
      expect(glyph.path.commands).toHaveLength(0);
    }
  });

  it("serves the injected development module and its diagnostics dependency", async () => {
    const server = await createServer({
      configFile: false,
      base: "/app/",
      root: app,
      logLevel: "silent",
      server: { host: "127.0.0.1", port: 0 },
      plugins: [materialSymbols()],
    });
    try {
      await server.listen();
      const url = server.resolvedUrls?.local[0] ?? "";
      const htmlResponse = await fetch(url);
      await expect(htmlResponse.text()).resolves.toContain(
        "/app/@id/__x00__virtual:ui-m3e-symbols-dev"
      );
      const devResponse = await fetch(
        new URL("@id/__x00__virtual:ui-m3e-symbols-dev", url)
      );
      expect(devResponse.status).toBe(200);
      const devModule = await devResponse.text();
      expect(devModule).toContain(
        'observeDevelopmentSymbols("/app/__ui-m3e-symbols/")'
      );
      const diagnosticsPath =
        /import\s*\{\s*reportDiagnostic\s*\}\s*from\s*["'](?<path>[^"']+)["']/u.exec(
          devModule
        )?.groups?.path;
      if (diagnosticsPath === undefined) {
        throw new Error("Development module did not import diagnostics");
      }
      const diagnosticsResponse = await fetch(new URL(diagnosticsPath, url));
      expect(diagnosticsResponse.status).toBe(200);
      await expect(diagnosticsResponse.text()).resolves.toContain(
        "reportDiagnostic"
      );
    } finally {
      await server.close();
    }
  });

  it("serves a small development subset for a name requested after start-up", async () => {
    const server = await createServer({
      configFile: false,
      base: "/app/",
      root: app,
      logLevel: "silent",
      server: { host: "127.0.0.1", port: 0 },
      plugins: [materialSymbols()],
    });
    try {
      await server.listen();
      const url = server.resolvedUrls?.local[0] ?? "";
      const name = "alarm";
      const cssResponse = await fetch(
        new URL(`__ui-m3e-symbols/${name}.css`, url)
      );
      expect(cssResponse.status).toBe(200);
      await expect(cssResponse.text()).resolves.toContain(
        `url("${name}.woff2")`
      );
      const response = await fetch(
        new URL(`__ui-m3e-symbols/${name}.woff2`, url)
      );
      expect(response.headers.get("content-type")).toBe("font/woff2");
      const bytes = await response.arrayBuffer();
      expect(bytes.byteLength).toBeLessThan(1800);
    } finally {
      await server.close();
    }
  });
});
