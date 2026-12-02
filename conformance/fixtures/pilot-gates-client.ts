/// <reference types="vite/client" />
/* oxlint-disable no-await-in-loop, promise/avoid-new */

import {
  captureHostStyle,
  checkHostStyleIsolation,
  checkReducedMotion,
  checkRtl,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";

import baseCss from "../../packages/core/css/base.css?url";
import buttonCss from "../../packages/core/css/components/button.css?url";
import iconCss from "../../packages/core/css/components/icon-button.css?url";
import webCss from "../../packages/web/css/buttons.css?url";

const element = (selector: string): HTMLElement => {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new TypeError(`Missing ${selector}`);
  }
  return found;
};

export const hostIsolation = async () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (doc === null) {
    throw new TypeError("Missing frame document");
  }
  const host = doc.createElement("div");
  host.innerHTML =
    '<button>Host button</button><span>Host text</span><input value="Host input">';
  doc.body.append(host);
  const elements = [...host.children];
  const before = elements.map((item) => captureHostStyle(item));
  for (const selector of ["#primary-action", "#primary-icon"]) {
    host.append(element(selector).cloneNode(true));
  }
  for (const path of [baseCss, webCss, buttonCss, iconCss]) {
    const style = doc.createElement("link");
    style.rel = "stylesheet";
    style.href = new URL(path, import.meta.url).href;
    await new Promise<void>((resolve, reject) => {
      style.addEventListener(
        "load",
        () => {
          resolve();
        },
        { once: true }
      );
      style.addEventListener(
        "error",
        () => {
          reject(new Error("Could not load pilot stylesheet"));
        },
        { once: true }
      );
      doc.head.append(style);
    });
  }
  const result = checkHostStyleIsolation(
    elements.map((item, index) => ({
      name: item.tagName,
      before: before[index] ?? [],
      after: captureHostStyle(
        item,
        before[index]?.map(({ property }) => property)
      ),
    }))
  );
  frame.remove();
  return result;
};

export const rtl = () => {
  const root = element("[data-button-pilot]");
  root.dir = "rtl";
  const button = element("#icon-and-label");
  const start = button.querySelector('[data-ui-m3e="button-leading-icon"]');
  const end = button.querySelector('[data-ui-m3e="button-trailing-icon"]');
  if (start === null || end === null) {
    throw new TypeError("Missing button icons");
  }
  const icon = element("#primary-icon");
  const surface = icon.querySelector('[data-ui-m3e="icon-button-surface"]');
  const glyph = icon.querySelector('[data-ui-m3e="icon-button-icon"]');
  if (surface === null || glyph === null) {
    throw new TypeError("Missing icon parts");
  }
  const face = surface.getBoundingClientRect();
  const image = glyph.getBoundingClientRect();
  return {
    gate: checkRtl([{ start, end }]),
    iconDirection: getComputedStyle(icon).direction,
    iconCentered:
      Math.abs(image.left + image.right - (face.left + face.right)) < 1,
  };
};

export const touch = (density: string) => {
  document.documentElement.dataset.uiM3eDensity = density;
};

export const touchGate = (selector: string) => {
  const control = element(selector);
  control.scrollIntoView({ block: "center", inline: "center" });
  return checkTouchTargets([{ name: selector, control }]);
};

export const agentPress = async (label: string) => {
  const agent = createAgent();
  return await agent.act({ steps: [{ ref: label, action: "press" }] });
};

export const agentToggle = async (label: string) => {
  const agent = createAgent();
  const entry = agent.snapshot().find((item) => item.label === label);
  const result = await agent.act({
    steps: [{ ref: label, action: "setPressed", args: [true] }],
  });
  return { entry, result };
};

export const reducedMotion = async (selector: string) => {
  const control = element(selector);
  return await checkReducedMotion({
    root: control,
    activate: () => {
      control.click();
    },
    hasFeedback: () =>
      control.style.getPropertyValue("--ui-m3e-button-press-progress") === "1",
    maximumFadeMs: 250,
  });
};
