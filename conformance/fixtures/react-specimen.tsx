import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";

import { fixtureLabel } from "./shared.js";

interface Props {
  readonly onReady?: () => void;
}

export const ReactSpecimen = ({ onReady }: Props) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <Button
      className="specimen"
      data-count={count}
      onClick={() => {
        setCount(count + 1);
      }}
    >
      {fixtureLabel}
    </Button>
  );
};
