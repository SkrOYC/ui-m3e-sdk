import { readFileSync } from "node:fs";
import process from "node:process";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  optimizeDeps: {
    entries: [
      "fixtures/blocks-client.ts",
      "fixtures/client.ts",
      "fixtures/pilot-client.ts",
      "fixtures/pilot-mixed-client.ts",
    ],
  },
  plugins: [
    svelte(),
    {
      name: "server-rendered-fixtures",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          const path = new URL(request.url ?? "/", "http://localhost");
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
          if (
            !path.pathname.startsWith("/fixtures/") ||
            path.pathname.includes(".")
          ) {
            next();
            return;
          }

          const respond = async (): Promise<void> => {
            try {
              const module: unknown = await server.ssrLoadModule(
                "/fixtures/server.ts"
              );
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
