import { Button } from "@ui-m3e-sdk/react/button";
import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import {
  invalidCases,
  pilotGlyph,
  pilotRows,
  primaryCases,
} from "./pilot-cases.js";
import type { PilotCase } from "./pilot-cases.js";

const glyph = (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d={pilotGlyph} />
  </svg>
);

const Specimen = ({ specimen }: { readonly specimen: PilotCase }) => {
  const [clicks, setClicks] = useState(0);
  const [changes, setChanges] = useState(0);
  const [source, setSource] = useState("");
  const [owned, setOwned] = useState(specimen.pressed);
  const {
    id,
    attributes,
    disabled,
    focusableWhenDisabled,
    defaultPressed,
    pressed,
    size,
    shape,
    toggle,
  } = specimen;
  const countsClicks = Object.hasOwn(attributes ?? {}, "data-count");
  const countsDisabled = Object.hasOwn(attributes ?? {}, "data-clicks");
  const bound = Object.hasOwn(attributes ?? {}, "data-owner");
  const tracksSource = id === "primary-toggle";
  const props = {
    ...attributes,
    "data-count": countsClicks ? clicks : undefined,
    "data-clicks": countsDisabled ? clicks : undefined,
    "data-changes": countsDisabled ? changes : undefined,
    "data-owner": bound ? owned : undefined,
    "data-source": tracksSource ? source : undefined,
    defaultPressed,
    disabled,
    focusableWhenDisabled,
    hidden: attributes?.hidden !== undefined,
    id,
    onClick:
      countsClicks || countsDisabled
        ? () => {
            setClicks((count) => count + 1);
          }
        : undefined,
    pressed: bound ? owned : pressed,
    shape,
    size,
    toggle,
  };

  if (specimen.family === "button") {
    return (
      <Button
        {...props}
        variant={specimen.variant}
        leadingIcon={specimen.icons === true ? glyph : undefined}
        trailingIcon={specimen.icons === true ? glyph : undefined}
        onPressedChange={(next, details) => {
          if (bound) {
            setOwned(next);
          }
          if (countsDisabled) {
            setChanges((count) => count + 1);
          }
          if (tracksSource) {
            setSource(details.source);
          }
        }}
      >
        {specimen.label}
      </Button>
    );
  }
  return (
    <IconButton
      {...props}
      icon={glyph}
      variant={specimen.variant}
      width={specimen.width}
      onPressedChange={(next) => {
        if (bound) {
          setOwned(next);
        }
        if (countsDisabled) {
          setChanges((count) => count + 1);
        }
      }}
    />
  );
};

interface Props {
  readonly broken: boolean;
  readonly mixedCases?: readonly PilotCase[];
  readonly onReady?: () => void;
}

const primary = (specimen: PilotCase): ReactNode => {
  const control = <Specimen key={specimen.id} specimen={specimen} />;
  if (specimen.id === "primary-icon-toggle") {
    return [
      <span id="icon-label" key="icon-label">
        Follow topic
      </span>,
      control,
    ];
  }
  if (specimen.id === "confirmed-icon") {
    return (
      <div key={specimen.id} data-agent-confirm="Pin the draft">
        {control}
      </div>
    );
  }
  return control;
};

export const ReactPilot = ({
  broken,
  mixedCases,
  onReady,
}: Props): React.JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  if (mixedCases !== undefined) {
    return <>{mixedCases.map(primary)}</>;
  }

  return (
    <>
      <section aria-label="Pilot controls">
        {primaryCases.map(primary)}
        {broken
          ? invalidCases.map((specimen) => (
              <Specimen key={specimen.id} specimen={specimen} />
            ))
          : null}
      </section>
      <section aria-label="Button scales and variants">
        {pilotRows.map((specimens) => (
          <div className="pilot-row" key={specimens[0]?.id}>
            {specimens.map((specimen) => (
              <Specimen key={specimen.id} specimen={specimen} />
            ))}
          </div>
        ))}
      </section>
    </>
  );
};
