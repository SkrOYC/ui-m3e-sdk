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
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import type { DepOptimizationMetadata, DevEnvironment } from "vite";
import { defineConfig } from "vite";

const familyPagePath =
  /^\/cases\/(?<family>[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/[A-Za-z0-9_-]+)*\/?$/u;
type DependencyOptimizer = NonNullable<DevEnvironment["depsOptimizer"]>;

const dependencyIds = (metadata: DepOptimizationMetadata): Set<string> =>
  new Set([
    ...Object.keys(metadata.optimized),
    ...Object.keys(metadata.discovered),
  ]);

const waitForOptimizedDependencies = async (
  environmentName: string,
  optimizer: DependencyOptimizer,
  scanFailed: () => boolean
): Promise<string | undefined> => {
  await optimizer.scanProcessing;

  if (scanFailed()) {
    return `${environmentName}: dependency scan failed`;
  }
  const expectedIds = dependencyIds(optimizer.metadata);
  await Promise.allSettled(
    optimizer.metadata.depInfoList.flatMap((dependency) =>
      dependency.processing === undefined ? [] : [dependency.processing]
    )
  );

  const missingIds = [...expectedIds].filter(
    (id) => optimizer.metadata.optimized[id] === undefined
  );
  if (missingIds.length > 0) {
    return `${environmentName}: dependency optimization did not commit ${missingIds.length} dependencies`;
  }
  return undefined;
};

export default defineConfig({
  optimizeDeps: {
    entries: [
      "cases/*/client.ts",
      "cases/*/*-client.ts",
      "fixtures/client.ts",
      "fixtures/*-client.ts",
      "fixtures/pilot-face.ts",
      "tests/*-client.ts",
    ],
    holdUntilCrawlEnd: false,
  },
  plugins: [
    svelte(),
    {
      name: "server-rendered-fixtures",
      configureServer(server) {
        const scanFailureEnvironments = new Set<string>();
        for (const environment of Object.values(server.environments)) {
          const logError = environment.logger.error.bind(environment.logger);
          environment.logger.error = (message, options) => {
            // Vite logs scan failure but still resolves scanProcessing.
            if (
              message.includes(
                "Failed to run dependency scan. Skipping dependency pre-bundling."
              )
            ) {
              scanFailureEnvironments.add(environment.name);
            }
            logError(message, options);
          };
        }
        const readinessByOptimizer = new Map<
          DependencyOptimizer,
          Promise<string | undefined>
        >();
        const readinessFor = async (
          environmentName: string,
          optimizer: DependencyOptimizer
        ): Promise<string | undefined> => {
          const existing = readinessByOptimizer.get(optimizer);
          if (existing !== undefined) {
            return await existing;
          }
          const readiness = waitForOptimizedDependencies(
            environmentName,
            optimizer,
            () => scanFailureEnvironments.has(environmentName)
          );
          readinessByOptimizer.set(optimizer, readiness);
          return await readiness;
        };
        server.httpServer?.once("listening", () => {
          for (const environment of Object.values(server.environments)) {
            if (environment.depsOptimizer !== undefined) {
              void readinessFor(environment.name, environment.depsOptimizer);
            }
          }
        });
        server.middlewares.use((request, response, next) => {
          const path = new URL(request.url ?? "/", "http://localhost");
          if (path.pathname === "/fixtures/harness-ready") {
            const respond = async (): Promise<void> => {
              try {
                const environmentResults = await Promise.all(
                  Object.values(server.environments).map(
                    async (environment) => {
                      const optimizer = environment.depsOptimizer;
                      if (optimizer === undefined) {
                        return [];
                      }
                      const failure = await readinessFor(
                        environment.name,
                        optimizer
                      );
                      return failure === undefined ? [] : [failure];
                    }
                  )
                );
                const failures = environmentResults.flat();
                response.setHeader("Content-Type", "text/plain; charset=utf-8");
                if (failures.length > 0) {
                  response.statusCode = 500;
                  response.end(failures.join("; "));
                  return;
                }
                response.end("ready");
              } catch (error: unknown) {
                response.statusCode = 500;
                response.end("Fixture harness dependencies are not ready.");
                server.config.logger.error(
                  error instanceof Error ? error.message : String(error)
                );
              }
            };
            void respond();
            return;
          }
          const fonts: Record<string, string | undefined> = {
            "/fixtures/pilot-font-regular.ttf":
              process.env.PILOT_VISUAL_FONT_REGULAR,
            "/fixtures/pilot-font-medium.ttf":
              process.env.PILOT_VISUAL_FONT_MEDIUM,
          };
          if (path.pathname in fonts) {
            const font = fonts[path.pathname];
            if (font === undefined) {
              response.statusCode = 500;
              response.end("devenv must provide the pilot fixture fonts.");
              return;
            }
            response.setHeader("Content-Type", "font/ttf");
            response.end(readFileSync(font));
            return;
          }
          const family = familyPagePath.exec(path.pathname)?.groups?.family;
          const pilotPage =
            path.pathname.startsWith("/fixtures/") &&
            !path.pathname.includes(".");
          const fixtureModule =
            family === undefined
              ? "/fixtures/server.ts"
              : `/cases/${family}/server.ts`;
          if (
            !pilotPage &&
            (family === undefined ||
              !existsSync(`${server.config.root}${fixtureModule}`))
          ) {
            next();
            return;
          }

          const respond = async (): Promise<void> => {
            try {
              const module: unknown = await server.ssrLoadModule(fixtureModule);
              if (
                typeof module !== "object" ||
                module === null ||
                !("renderFixture" in module) ||
                typeof module.renderFixture !== "function"
              ) {
                throw new TypeError("The fixture server renderer is missing.");
              }
              const html: unknown = Reflect.apply(
                module.renderFixture,
                undefined,
                [path.pathname, path.searchParams]
              );
              if (typeof html !== "string") {
                response.statusCode = 404;
                response.end("Unknown fixture");
                return;
              }
              response.setHeader("Content-Type", "text/html; charset=utf-8");
              response.end(
                await server.transformIndexHtml(path.pathname, html)
              );
            } catch (error: unknown) {
              response.statusCode = 500;
              response.end("Unable to render fixture.");
              server.config.logger.error(
                error instanceof Error ? error.message : String(error)
              );
            }
          };

          void respond();
        });
      },
    },
  ],
  resolve: {
    dedupe: ["@ui-sdk/core", "react", "react-dom", "svelte"],
  },
  server: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
  ssr: {
    noExternal: ["@ui-sdk/svelte", "@ui-m3e-sdk/svelte"],
  },
});
