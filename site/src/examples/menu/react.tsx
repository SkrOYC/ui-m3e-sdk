import { Menu } from "@ui-m3e-sdk/react/menu";
import type { ReactElement } from "react";

const items = [
  { kind: "action", label: "Copy", value: "copy" },
  { kind: "action", label: "Rename", value: "rename" },
] as const;

export const Example = (): ReactElement => (
  <Menu items={items} label="Project actions" />
);
