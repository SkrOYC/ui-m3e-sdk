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

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Connect, Plugin, ResolvedConfig } from "vite";

import {
  createSymbolAssets,
  fontFile,
  stylesheetFile,
  symbolLayout,
} from "./assets.js";
import { buildSymbolAssets } from "./build.js";
import { getCodePoint } from "./codepoints.js";
import { scanSymbolText } from "./scan.js";
import type { SymbolScanOptions } from "./scan.js";

const devClient = "virtual:ui-m3e-symbols-dev";
const devClientId = `\0${devClient}`;
const devClientFile = fileURLToPath(new URL("development.js", import.meta.url));
const devAssets = "__ui-m3e-symbols/";
const diagnostics = "@ui-m3e-sdk/core/diagnostics";
const assetRequest = /^(?<name>[a-z0-9_]+)\.(?<extension>css|woff2)$/u;

export const materialSymbols = (options: SymbolScanOptions = {}): Plugin => {
  let config: ResolvedConfig;
  const devCache = new Map<string, ReturnType<typeof createSymbolAssets>>();
  const moduleNames = new Map<string, readonly string[]>();
  const htmlNames = new Map<string, readonly string[]>();

  return {
    name: "ui-m3e-symbols",
    enforce: "pre",
    buildStart() {
      moduleNames.clear();
      htmlNames.clear();
    },
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      const assetPath = `${server.config.base}${devAssets}`;
      const serveAsset = async (
        request: Connect.IncomingMessage,
        response: Parameters<Connect.NextHandleFunction>[1]
      ): Promise<void> => {
        const asset = request.url?.split("?", 1)[0]?.slice(1) ?? "";
        const nameParts = assetRequest.exec(asset)?.groups;

        try {
          if (request.method !== "GET" && request.method !== "HEAD") {
            response.writeHead(405, { Allow: "GET, HEAD" }).end();
            return;
          }
          if (asset === stylesheetFile) {
            response
              .writeHead(200, { "Content-Type": "text/css; charset=utf-8" })
              .end(symbolLayout);
            return;
          }
          if (
            nameParts === undefined ||
            getCodePoint(nameParts.name) === undefined
          ) {
            response.writeHead(404).end();
            return;
          }

          const { name, extension } = nameParts;
          let assets = devCache.get(name);
          if (!assets) {
            assets = createSymbolAssets(
              [name],
              `${name}.woff2`,
              `UI M3E Symbol ${name}`
            );
            devCache.set(name, assets);
          }

          const result = await assets;
          if (extension === "css") {
            response
              .writeHead(200, { "Content-Type": "text/css; charset=utf-8" })
              .end(result.stylesheet);
          } else {
            response
              .writeHead(200, { "Content-Type": "font/woff2" })
              .end(result.font);
          }
        } catch (error: unknown) {
          if (nameParts !== undefined) {
            devCache.delete(nameParts.name);
          }
          server.config.logger.error(
            `Material Symbols could not serve "${asset}": ${String(error)}`
          );
          if (!response.headersSent) {
            response.writeHead(500);
          }
          response.end();
        }
      };
      server.middlewares.use(assetPath, (request, response) => {
        void serveAsset(request, response);
      });
    },
    async resolveId(id, importer) {
      if (config.command !== "serve") {
        return null;
      }
      if (id === devClient) {
        return devClientId;
      }
      if (id === diagnostics && importer === devClientId) {
        return (
          (await this.resolve(id, path.join(config.root, "index.html"), {
            skipSelf: true,
          })) ?? (await this.resolve(id, devClientFile, { skipSelf: true }))
        );
      }
      return null;
    },
    async load(id) {
      if (id !== devClientId) {
        return null;
      }
      const source = await readFile(devClientFile, "utf-8");
      return `${source}\nobserveDevelopmentSymbols(${JSON.stringify(`${config.base}${devAssets}`)});`;
    },
    transform(code, id) {
      if (config.command === "build" && config.build.ssr === false) {
        const names = scanSymbolText(code);
        if (id.endsWith(".html")) {
          htmlNames.set(id, names);
        } else {
          moduleNames.set(id, names);
        }
      }
      return null;
    },
    transformIndexHtml: {
      order: "post",
      handler(_html, context) {
        if (config.command === "serve") {
          return [
            {
              tag: "link",
              attrs: {
                rel: "stylesheet",
                href: `${config.base}${devAssets}${stylesheetFile}`,
              },
            },
            {
              tag: "script",
              attrs: {
                type: "module",
                src: `${config.base}@id/__x00__${devClient}`,
              },
            },
          ];
        }
        const base =
          config.base === "./" || config.base === ""
            ? `${path.posix.relative(path.posix.dirname(context.path), "/") || "."}/`
            : config.base;
        return [
          {
            tag: "link",
            attrs: { rel: "stylesheet", href: `${base}${stylesheetFile}` },
          },
        ];
      },
    },
    async generateBundle(_output, bundle) {
      if (config.command !== "build" || config.build.ssr !== false) {
        return;
      }

      const explicitSources =
        options.sources !== undefined || options.root !== undefined;
      const names = new Set(options.manual);
      if (!explicitSources) {
        for (const values of htmlNames.values()) {
          for (const name of values) {
            names.add(name);
          }
        }
        for (const output of Object.values(bundle)) {
          if (output.type !== "chunk") {
            continue;
          }
          for (const [id, module] of Object.entries(output.modules)) {
            if (module.renderedLength === 0) {
              continue;
            }
            for (const name of moduleNames.get(id) ?? []) {
              names.add(name);
            }
          }
        }
      }
      const assets = await buildSymbolAssets(
        explicitSources
          ? { ...options, root: options.root ?? config.root }
          : { sources: [], manual: [...names] }
      );
      this.emitFile({
        type: "asset",
        fileName: stylesheetFile,
        source: assets.stylesheet,
      });
      if (assets.font) {
        this.emitFile({
          type: "asset",
          fileName: fontFile,
          source: assets.font,
        });
      }
    },
  };
};
