import { foundationPartAttributes, renderMarkup } from "@ui-m3e-sdk/web/server";
import { button } from "@ui-sdk/core/button";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { render } from "svelte/server";

import Pilot from "./pilot.svelte";
import { ReactSpecimen } from "./react-specimen.js";
import {
  agentConfirmation,
  agentLabel,
  fixtureLabel,
  frameworks,
} from "./shared.js";
import type { Framework } from "./shared.js";
import SvelteSpecimen from "./svelte-specimen.svelte";

const renderWebSpecimen = (): string => {
  const instance = button({ id: "fixture-web" });
  try {
    return renderMarkup({
      tag: "ui-button",
      children: [
        {
          tag: "button",
          attributes: {
            ...foundationPartAttributes(instance.part("root", {})),
            class: "specimen",
            "data-count": "0",
          },
          children: [fixtureLabel],
        },
      ],
    });
  } finally {
    instance.destroy();
  }
};

const renderers: Record<Framework, () => string> = {
  react: () => renderToString(createElement(ReactSpecimen)),
  svelte: () => render(SvelteSpecimen).body,
  web: renderWebSpecimen,
};

export const renderFixture = (
  urlPath: string,
  params: URLSearchParams
): string | undefined => {
  const name = urlPath.slice("/fixtures/".length);
  if (name === "buttons-svelte") {
    const broken = params.has("broken");
    return `<!doctype html>
      <html lang="en" data-ui-m3e-scheme="auto" data-ui-m3e-motion="auto">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Button pilot</title>
          <link rel="stylesheet" href="/fixtures/pilot.css">
        </head>
        <body>
          <main data-button-pilot ${broken ? "data-broken" : ""}>${render(Pilot, { props: { broken } }).body}</main>
          <script type="module" src="/fixtures/pilot-client.ts"></script>
        </body>
      </html>`;
  }
  const fixture = frameworks.find((framework) => framework === name);
  if (name !== "mixed" && name !== "gates" && fixture === undefined) {
    return undefined;
  }

  const selected = name === "mixed" ? frameworks : [fixture ?? "web"];
  const specimens = selected
    .map(
      (framework) =>
        `<div data-fixture="${framework}">${renderers[framework]()}</div>`
    )
    .join("");
  const probes =
    name === "gates"
      ? `<div data-agent-confirm="${agentConfirmation}">
      <ui-switch aria-label="${agentLabel}"><ui-switch-thumb></ui-switch-thumb></ui-switch>
      </div>
      <p id="host">Existing app content</p>
      <div id="direction" dir="rtl"><span id="start">Start</span><span id="end">End</span></div>
      <button id="feedback" type="button" aria-pressed="false">Apply</button>
      <button id="accessible" type="button">${params.has("broken") ? "" : "Accessible control"}</button>`
      : "";

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>Conformance fixture</title>
        <link rel="stylesheet" href="/fixtures/fixture.css">
      </head>
      <body>
        <main>${specimens}${probes}</main>
        <script type="module" src="/fixtures/client.ts"></script>
      </body>
    </html>`;
};
