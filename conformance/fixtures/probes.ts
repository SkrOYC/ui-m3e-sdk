import { baselineTheme } from "@ui-m3e-sdk/core/theme";
import type { Theme } from "@ui-m3e-sdk/core/theme";
import {
  captureHostStyle,
  captureParity,
  checkAccessibility,
  checkAgentApproval,
  checkAgentOperability,
  checkAgentVeto,
  checkForcedColors,
  checkHostStyleIsolation,
  checkParity,
  checkReducedMotion,
  checkRtl,
  checkServerEquivalence,
  checkThemeContrast,
  checkTouchTargets,
} from "@ui-m3e-sdk/testing";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";
import { createAgent } from "@ui-sdk/web/agent";

import { agentConfirmation, agentLabel, frameworks } from "./shared.js";
import type { Framework } from "./shared.js";

const element = (selector: string): HTMLElement => {
  const match = document.querySelector(selector);
  if (!(match instanceof HTMLElement)) {
    throw new TypeError(`Missing fixture element ${selector}.`);
  }
  return match;
};

const specimen = (framework: Framework): HTMLElement =>
  element(`[data-fixture="${framework}"]`);

interface Gates {
  accessibility: () => Promise<ReleaseGateResult>;
  themeContrast: (broken: boolean) => ReleaseGateResult;
  touchTarget: (framework: Framework) => ReleaseGateResult;
  agentOperability: () => Promise<ReleaseGateResult>;
  agentApproval: () => Promise<ReleaseGateResult>;
  agentVeto: (broken: boolean) => Promise<ReleaseGateResult>;
  equivalence: (
    framework: Framework,
    serverMarkup: string
  ) => ReleaseGateResult;
  parity: (trees: Readonly<Record<Framework, string>>) => ReleaseGateResult;
  hostStyleIsolation: (broken: boolean) => ReleaseGateResult;
  rtl: () => ReleaseGateResult;
  reducedMotion: () => Promise<ReleaseGateResult>;
  forcedColors: () => ReleaseGateResult;
}

declare global {
  interface Window {
    fixtureGates: Gates;
  }
}

const deny = (): boolean => false;

export const setupProbes = (): void => {
  const switchControl = document.querySelector("ui-switch");

  let decide: (prompt?: string) => boolean | Promise<boolean> = deny;
  let veto = false;
  let ignoreVeto = false;
  const sources: string[] = [];
  const bridge = createAgent({
    allow: async ({ confirm }) => await decide(confirm),
  });

  const actionCase = {
    action: "setChecked",
    after: true,
    args: [true],
    before: false,
    bridge,
    label: agentLabel,
    observe: () => switchControl?.checked,
    state: { key: "checked", value: false },
  };

  window.fixtureGates = {
    accessibility: async () => await checkAccessibility(),
    themeContrast(broken) {
      const theme: Theme = broken
        ? {
            ...baselineTheme,
            colors: {
              ...baselineTheme.colors,
              standard: {
                ...baselineTheme.colors.standard,
                light: {
                  ...baselineTheme.colors.standard.light,
                  "on-primary": baselineTheme.colors.standard.light.primary,
                },
              },
            },
          }
        : baselineTheme;
      return checkThemeContrast(theme);
    },
    touchTarget: (framework) =>
      checkTouchTargets([
        {
          control: element(`[data-fixture="${framework}"] button`),
          name: framework,
        },
      ]),
    async agentOperability() {
      decide = () => true;
      return await checkAgentOperability(actionCase);
    },
    async agentApproval() {
      return await checkAgentApproval({
        ...actionCase,
        changeCount: () => sources.length,
        confirmation: agentConfirmation,
        setApproval: (next) => {
          decide = next;
        },
      });
    },
    async agentVeto(broken) {
      decide = () => true;
      ignoreVeto = broken;
      return await checkAgentVeto({
        ...actionCase,
        readChangeSources: () => sources,
        setVeto: (next) => {
          veto = next;
        },
      });
    },
    equivalence: (framework, serverMarkup) =>
      checkServerEquivalence(serverMarkup, specimen(framework)),
    parity: (trees) =>
      checkParity(
        frameworks.map((framework) =>
          captureParity(framework, specimen(framework), trees[framework])
        )
      ),
    hostStyleIsolation(broken) {
      const host = element("#host");
      const before = captureHostStyle(host, [
        "color",
        "font-size",
        "font-weight",
      ]);
      const style = document.createElement("style");
      style.textContent = broken
        ? "p { font-weight: bold }"
        : ".specimen { font-weight: bold }";
      document.head.append(style);
      try {
        return checkHostStyleIsolation([
          {
            after: captureHostStyle(host, [
              "color",
              "font-size",
              "font-weight",
            ]),
            before,
            name: "Host paragraph",
          },
        ]);
      } finally {
        style.remove();
      }
    },
    rtl: () => checkRtl([{ end: element("#end"), start: element("#start") }]),
    async reducedMotion() {
      const feedback = element("#feedback");
      return await checkReducedMotion({
        activate: () => {
          feedback.click();
        },
        hasFeedback: () => feedback.getAttribute("aria-pressed") === "true",
        maximumFadeMs: 150,
        root: feedback,
      });
    },
    forcedColors: () =>
      checkForcedColors([
        {
          control: element("#feedback"),
          name: "Apply",
          systemColors: [
            { property: "color", value: "ButtonText" },
            { property: "background-color", value: "ButtonFace" },
            { property: "border-top-color", value: "ButtonText" },
          ],
        },
      ]),
  };

  switchControl?.addEventListener("checkedchange", (event) => {
    sources.push(event.detail.source);
    if (veto && !ignoreVeto) {
      event.preventDefault();
    }
  });
};
