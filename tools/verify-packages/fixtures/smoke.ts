import "@ui-m3e-sdk/core/css/index.css";
import "@ui-m3e-sdk/web/css/buttons.css";
import "@ui-m3e-sdk/web/button";
import "@ui-m3e-sdk/web/card";
import "@ui-m3e-sdk/web/dialog";
import "@ui-m3e-sdk/web/icon-button";
import "@ui-m3e-sdk/web/menu";
import "@ui-m3e-sdk/web/navigation";
import "@ui-m3e-sdk/web/loading-indicator";
import "@ui-m3e-sdk/web/text-field";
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
import {
  renderButton,
  renderCard,
  renderLoadingIndicator,
  renderMenu,
  renderNavigation,
  renderSwitch,
} from "@ui-m3e-sdk/web/server";
import { createAgent } from "@ui-sdk/web/agent";

import "./diagnostics.ts";

const menu = { id: "actions", items: [], label: "Actions" };
const fallback = renderMenu({
  ...menu,
  // @ts-expect-error Exercise an unsupported value from a JavaScript consumer.
  variant: "rejected-variant",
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

main.insertAdjacentHTML(
  "beforeend",
  `
  <ui-m3e-menu variant="rejected-variant" motion="instant">
    <template><button>Actions</button><ui-menu-content><ui-menu-item>Save</ui-menu-item></ui-menu-content></template>
  </ui-m3e-menu>
  <ui-m3e-button variant="rejected-variant" shape="rejected-shape" size="large" type="rejected-type" disabled>Save</ui-m3e-button>
  <ui-m3e-icon-button width="rejected-width" size="rejected-size" variant="standard" aria-label="Add">+</ui-m3e-icon-button>
  <ui-m3e-card variant="rejected-variant">Card</ui-m3e-card>
  <ui-m3e-switch icons="rejected-icons" aria-label="Mute"></ui-m3e-switch>
  <ui-m3e-text-field variant="rejected-variant" label="Name"></ui-m3e-text-field>
  <ui-m3e-dialog form="rejected-form"><template><ui-dialog-trigger>Confirm</ui-dialog-trigger></template></ui-m3e-dialog>
`
);
const bare = main.querySelector("ui-m3e-menu");
if (
  !bare?.querySelector("ui-menu[data-variant=standard][data-motion=instant]")
) {
  throw new Error("Expected the bare Menu to fall back to standard.");
}
bare.setAttribute("motion", "rejected-motion");
if (
  !bare.querySelector("ui-menu[data-variant=standard][data-motion=animated]")
) {
  throw new Error("Expected the updated Menu to use animated motion.");
}
bare.setAttribute("variant", "rejected-variant");
bare.setAttribute("motion", "rejected-motion");
bare.setAttribute("title", "Actions");
bare.setAttribute("variant", "vibrant");
bare.removeAttribute("motion");
document.documentElement.dataset.results = JSON.stringify(results);

document.addEventListener("prepare-controls", () => {
  const rejected = {
    toString() {
      throw new Error("Unexpected conversion of a rejected option.");
    },
  };
  const button = {
    attributes: { name: "action", value: "save" },
    label: ["Save"],
    type: "submit",
  } as const;
  const card = { children: ["Summary"] };
  const progress = { label: "Loading", value: 0.5 };
  const navigation = {
    destinations: [{ icon: "home", label: "Home", value: "home" }],
    label: "Pages",
  };
  const rejectedAppearance = {
    layout: "rejected-layout",
    barHeight: 42,
    indicatorWidth: rejected,
    mediumForm: null,
    railAlignment: false,
    railWidth: "rejected-width",
  };
  const prepared = [
    // @ts-expect-error JavaScript callers can supply unsupported options.
    renderButton({ ...button, variant: 42, toggle: "rejected-toggle" }),
    // @ts-expect-error Exercise a value that cannot be converted to text.
    renderCard({ ...card, variant: rejected, clickable: "rejected-clickable" }),
    // @ts-expect-error A truthy string must not enable contained mode.
    renderLoadingIndicator({ ...progress, contained: "rejected-contained" }),
    // @ts-expect-error Exercise invalid strings alongside non-string options.
    renderNavigation({ ...navigation, ...rejectedAppearance }),
  ].join("");
  const defaults = [
    renderButton(button),
    renderCard(card),
    renderLoadingIndicator(progress),
    renderNavigation(navigation),
  ].join("");
  if (prepared !== defaults) {
    throw new Error(
      "Prepared controls must match the omitted options exactly."
    );
  }
  const region = document.createElement("section");
  region.id = "prepared";
  region.innerHTML =
    prepared +
    renderCard({
      ...card,
      clickable: false,
      href: "/summary",
      variant: "outlined",
    }) +
    renderLoadingIndicator({ ...progress, contained: true });
  document.body.append(region);
});
