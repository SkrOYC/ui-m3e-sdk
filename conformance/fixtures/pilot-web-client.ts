export const setupWebPilot = async (target: HTMLElement): Promise<void> => {
  await import("@ui-m3e-sdk/web/button");
  await import("@ui-m3e-sdk/web/icon-button");

  for (const control of target.querySelectorAll<HTMLButtonElement>(
    "button[data-count], button[data-clicks]"
  )) {
    control.addEventListener("click", (event) => {
      if (event.defaultPrevented) {
        return;
      }
      const key = Object.hasOwn(control.dataset, "count") ? "count" : "clicks";
      control.dataset[key] = String(Number(control.dataset[key]) + 1);
    });
  }
  for (const toggle of target.querySelectorAll("ui-toggle")) {
    const control = toggle.querySelector("button");
    const host = toggle.parentElement;
    if (control === null || host === null) {
      continue;
    }
    host.addEventListener("pressedchange", (event) => {
      const detail: unknown =
        event instanceof CustomEvent ? event.detail : undefined;
      if (
        typeof detail !== "object" ||
        detail === null ||
        !("value" in detail) ||
        typeof detail.value !== "boolean"
      ) {
        return;
      }
      if (
        Object.hasOwn(control.dataset, "source") &&
        "source" in detail &&
        typeof detail.source === "string"
      ) {
        control.dataset.source = detail.source;
      }
      if (Object.hasOwn(control.dataset, "owner")) {
        const pressed = String(detail.value);
        control.dataset.owner = pressed;
        host.setAttribute("pressed", pressed);
      }
      if (Object.hasOwn(control.dataset, "changes")) {
        control.dataset.changes = String(Number(control.dataset.changes) + 1);
      }
    });
  }
};
