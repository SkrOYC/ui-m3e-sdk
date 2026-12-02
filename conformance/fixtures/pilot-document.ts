import type { Framework } from "./shared.js";

export const renderPilotDocument = (
  framework: Framework | "mixed",
  markup: string,
  broken = false,
  picture = false
): string => `<!doctype html>
  <html lang="en" data-ui-m3e-scheme="auto" data-ui-m3e-motion="auto">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Button pilot</title>
      <link rel="stylesheet" href="/fixtures/pilot.css">
      ${picture ? '<link rel="stylesheet" href="/fixtures/pilot-pictures.css">' : ""}
    </head>
    <body>
      <main data-button-pilot="${framework}" ${broken ? "data-broken" : ""}>${markup}</main>
      <script type="module" src="/fixtures/pilot-${framework === "mixed" ? "mixed-" : ""}client.ts"></script>
    </body>
  </html>`;
