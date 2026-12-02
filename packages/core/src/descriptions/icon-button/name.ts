import { reportDiagnostic } from "../../diagnostics/index.js";
import { iconButtonDescription } from "./description.js";

const idSeparator = /\s+/u;
const hasText = (value: string | null | undefined): boolean =>
  Boolean(value?.trim());

const hasLabel = (label: Element | null): boolean =>
  label !== null &&
  (hasText(label.textContent) ||
    hasText(label.getAttribute("aria-label")) ||
    hasText(label.getAttribute("alt")) ||
    hasText(label.getAttribute("title")) ||
    [...label.querySelectorAll("[aria-label], img[alt], svg > title")].some(
      (child) =>
        hasText(child.getAttribute("aria-label")) ||
        hasText(child.getAttribute("alt")) ||
        hasText(child.textContent)
    ));

export const reportUnnamedIconButton = (control: HTMLButtonElement): void => {
  const labelledBy =
    control.getAttribute("aria-labelledby")?.trim().split(idSeparator) ?? [];
  const root = control.getRootNode();
  const scope =
    root instanceof Document || root instanceof ShadowRoot
      ? root
      : control.ownerDocument;

  if (
    hasText(control.getAttribute("aria-label")) ||
    hasText(control.title) ||
    labelledBy.some(
      (id) => id !== "" && hasLabel(scope.querySelector(`#${CSS.escape(id)}`))
    ) ||
    [...(control.labels ?? [])].some(hasLabel)
  ) {
    return;
  }

  reportDiagnostic(iconButtonDescription.rules[0].reportId);
};
