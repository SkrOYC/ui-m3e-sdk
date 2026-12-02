import { Navigation } from "@ui-m3e-sdk/react/navigation";
import type { ReactElement } from "react";

const destinations = [
  { icon: "home", label: "Home", value: "home" },
  { icon: "search", label: "Search", value: "search" },
] as const;

export const Example = (): ReactElement => (
  <Navigation destinations={destinations} label="Project navigation" />
);
