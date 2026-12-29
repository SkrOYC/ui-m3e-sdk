import { Menu } from "@ui-m3e-sdk/react/menu";
import type { ReactElement } from "react";
import { useState } from "react";

const items = [
  {
    kind: "radio-group",
    value: "sort",
    label: "Project order",
    showLabel: true,
    defaultValue: "Recently edited",
    items: [
      { label: "Recently edited", value: "Recently edited" },
      { label: "Date created", value: "Date created" },
      { label: "Name", value: "Name" },
    ],
  },
] as const;

export const Example = (): ReactElement => {
  const [order, setOrder] = useState("Recently edited");

  return (
    <div className="specimen-demo">
      <output className="specimen-detail">Sort order: {order}</output>
      <Menu items={items} label="Sort projects" onValueChange={setOrder} />
    </div>
  );
};
