import { Navigation } from "@ui-m3e-sdk/react/navigation";
import type { ReactElement } from "react";
import { useState } from "react";

const destinations = [
  { icon: "home", label: "Home", value: "Home" },
  { icon: "search", label: "Search", value: "Search" },
] as const;

export const Example = (): ReactElement => {
  const [destination, setDestination] = useState("Home");

  return (
    <div className="specimen-demo">
      <Navigation
        defaultValue="Home"
        destinations={destinations}
        label="Project navigation"
        onValueChange={setDestination}
      />
      <output className="specimen-detail">
        Current destination: {destination}
      </output>
    </div>
  );
};
