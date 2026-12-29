import "@ui-m3e-sdk/core/css/index.css";
import "@ui-m3e-sdk/web/css/buttons.css";
import "@ui-m3e-sdk/web/switch";
import {
  baselineTheme,
  createTheme,
  reportThemeContrast,
} from "@ui-m3e-sdk/core/theme";
import {
  checkAccessibility,
  checkAgentOperability,
  checkThemeContrast,
} from "@ui-m3e-sdk/testing";
import { renderMenu, renderSwitch } from "@ui-m3e-sdk/web/server";
import { createAgent } from "@ui-sdk/web/agent";

import "./diagnostics.ts";

const menu = { id: "actions", items: [], label: "Actions" };
const fallback = renderMenu({
  ...menu,
  // @ts-expect-error Exercise an unsupported value from a JavaScript consumer.
  variant: "unknown-variant",
});
if (fallback !== renderMenu({ ...menu, variant: "standard" })) {
  throw new Error("An unsupported Menu variant must render the standard Menu.");
}

const bridge = createAgent();
const main = document.querySelector("main");
if (main === null) {
  throw new Error("Missing the packed consumer page's main region.");
}
main.insertAdjacentHTML(
  "afterbegin",
  renderSwitch({ attributes: { "aria-label": "Notifications" } })
);
const control = main.querySelector('[role="switch"]');
if (control === null) {
  throw new Error("The installed Web adapter did not render its Switch.");
}

const results = [
  await checkAccessibility(),
  checkThemeContrast(baselineTheme),
  await checkAgentOperability({
    action: "setChecked",
    after: "true",
    args: [true],
    before: "false",
    bridge,
    label: "Notifications",
    observe: () => control.getAttribute("aria-checked"),
    state: { key: "checked", value: false },
  }),
];
document.documentElement.dataset.results = JSON.stringify(results);

const failingTheme = createTheme({
  colorRoles: {
    "on-primary": { light: { standard: "#345678" } },
    primary: { light: { standard: "#345678" } },
  },
  name: "failing-theme",
  sourceColors: { primary: "#006874" },
});
const report = reportThemeContrast(failingTheme, {
  contrastLevel: "standard",
  scheme: "light",
});
document.documentElement.dataset.failingTheme = JSON.stringify({
  failure: report.failures.find(
    ({ pair }) =>
      pair.foreground === "on-primary" && pair.background === "primary"
  ),
  pairsChecked: report.pairsChecked,
  passes: report.passes,
  values: [
    failingTheme.colors.standard.light["on-primary"],
    failingTheme.colors.standard.light.primary,
  ],
});
