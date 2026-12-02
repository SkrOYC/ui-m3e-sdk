import { reportTextToggle } from "@ui-m3e-sdk/core/descriptions/button";

import { ButtonControl, defineControl } from "./control.js";

export { buttonMarkup, renderButton } from "../server/buttons.js";
export type { ButtonProps } from "../server/buttons.js";

export class ButtonElement extends ButtonControl {
  protected override checkControl(_control: HTMLButtonElement): void {
    reportTextToggle({
      toggle: this.hasAttribute("toggle"),
      variant: this.getAttribute("variant") === "text" ? "text" : undefined,
    });
  }
}

if (typeof customElements !== "undefined") {
  defineControl("ui-m3e-button", ButtonElement);
}
