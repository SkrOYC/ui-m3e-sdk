import { bindPress, interactionFeedback } from "@ui-m3e-sdk/core/blocks";

export const connectBlocksSpecimen = (control: HTMLButtonElement): void => {
  bindPress(control, {
    onPressChange(pressed) {
      const feedback = interactionFeedback({ pressed });
      control.toggleAttribute(
        "data-feedback-pressed",
        feedback.state === "pressed"
      );
    },
  });
  control.addEventListener("click", () => {
    control.setAttribute(
      "aria-pressed",
      String(control.getAttribute("aria-pressed") !== "true")
    );
  });
};
