import { reportUnnamedIconButton } from "@ui-m3e-sdk/core/descriptions/icon-button";

import { ButtonControl, defineControl } from "../button/control.js";

export { iconButtonMarkup, renderIconButton } from "../server/buttons.js";
export type { IconButtonProps } from "../server/buttons.js";

export class IconButtonElement extends ButtonControl {
  protected override readonly checkControl: typeof reportUnnamedIconButton =
    reportUnnamedIconButton;
}

if (typeof customElements !== "undefined") {
  defineControl("ui-m3e-icon-button", IconButtonElement);
}
