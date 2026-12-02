import {
  renderButton,
  renderCard,
  renderDialog,
  renderIconButton,
  renderLoadingIndicator,
  renderMenu,
  renderNavigation,
  renderSwitch,
  renderTextField,
} from "@ui-m3e-sdk/web/server";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { render } from "svelte/server";

import { ReactFixture } from "./react-fixture.js";
import { destinations, menuItems } from "./specimens.js";
import SvelteFixture from "./svelte-fixture.svelte";

const renderWebFixture = (): string =>
  [
    renderButton({ label: ["Pin project"], toggle: true, variant: "filled" }),
    renderIconButton({
      attributes: { "aria-label": "Add to favorites" },
      icon: [
        {
          attributes: {
            "aria-hidden": "true",
            "data-ui-m3e-symbol": "favorite",
          },
          tag: "span",
        },
      ],
      toggle: true,
    }),
    renderSwitch({ attributes: { "aria-label": "Notifications" } }),
    renderTextField({
      id: "web-project-name",
      label: "Project name",
      name: "project",
    }),
    renderCard({ children: ["Project summary"], variant: "outlined" }),
    renderDialog({
      id: "web-share",
      parts: [
        { part: "headline", text: "Share project" },
        { part: "body", text: "Choose who can see this project." },
        { part: "actions", actions: [{ label: "Cancel", value: "cancel" }] },
      ],
      trigger: "Share",
    }),
    renderMenu({ id: "web-menu", items: menuItems, label: "Project actions" }),
    renderLoadingIndicator({ label: "Uploading", value: 0.5 }),
    renderNavigation({ destinations, label: "Project navigation" }),
  ].join("");

export const renderMixedFixture = (html: string): string =>
  html
    .replace("<!--react-->", () => renderToString(createElement(ReactFixture)))
    .replace("<!--svelte-->", () => render(SvelteFixture).body)
    .replace("<!--web-->", renderWebFixture);
