import { partAttrs } from "@ui-sdk/core/testing";

export { renderAheadOfTime, renderMarkup } from "./markup.js";
export type { MarkupElement, MarkupNode } from "./markup.js";

export const foundationPartAttributes = (
  part: Parameters<typeof partAttrs>[0]
): Readonly<Record<string, string | undefined>> => partAttrs(part);
