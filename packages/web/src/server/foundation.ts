import { partAttrs } from "@ui-sdk/core/testing";

export const foundationPartAttributes = (
  part: Parameters<typeof partAttrs>[0]
): Readonly<Record<string, string | undefined>> => partAttrs(part);
