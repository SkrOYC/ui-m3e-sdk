import { foundationPartAttributes, renderMarkup } from "@ui-m3e-sdk/web/server";
import { button } from "@ui-sdk/core/button";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { render } from "svelte/server";

import { mixedPilotCases } from "./pilot-cases.js";
import { renderPilotDocument } from "./pilot-document.js";
import MixedPilot from "./pilot-mixed.svelte";
import { ReactPilot } from "./pilot-react.js";
import { renderWebPilot, renderWebPilotControls } from "./pilot-web.js";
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
  if (name === "buttons-mixed") {
    const mixed: Record<Framework, string> = {
      react: renderToString(
        createElement(ReactPilot, {
          broken: false,
          mixedCases: mixedPilotCases.react,
        })
      ),
      svelte: render(MixedPilot).body,
      web: renderWebPilotControls(mixedPilotCases.web),
    };
    return renderPilotDocument(
      "mixed",
      frameworks
        .map(
          (framework) =>
            `<section data-pilot-framework="${framework}">${mixed[framework]}</section>`
        )
        .join("")
    );
  }
  if (name === "blocks") {
    return `<!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Building Blocks specimen</title>
          <link rel="stylesheet" href="/fixtures/blocks.css">
        </head>
        <body>
          <main><button class="blocks-specimen" type="button" aria-pressed="false">Remember preference</button></main>
          <script type="module" src="/fixtures/blocks-client.ts"></script>
        </body>
      </html>`;
  }
  const pilot = frameworks.find((framework) => `buttons-${framework}` === name);
  if (pilot !== undefined) {
    const broken = params.has("broken");
    const tooltip = params.has("tooltip");
    const renderPilot: Record<Framework, () => string> = {
      react: () =>
        renderToString(createElement(ReactPilot, { broken, tooltip })),
      svelte: () => render(Pilot, { props: { broken, tooltip } }).body,
      web: () => renderWebPilot(broken, tooltip),
    };
    return renderPilotDocument(
      pilot,
      renderPilot[pilot](),
      broken,
      params.has("picture")
    );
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
