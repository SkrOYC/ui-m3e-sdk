import { Button } from "@ui-m3e-sdk/react/button";
import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import {
  bookmarkFilled,
  bookmarkOutline,
  expressiveButtonRows,
  expressiveIconRows,
  iconBookmark,
  invalidCases,
  namedTooltip,
  pilotGlyph,
  pilotRows,
  primaryCases,
  stretchedButton,
} from "./pilot-cases.js";
import type { PilotCase } from "./pilot-cases.js";

const glyph = (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d={pilotGlyph} />
  </svg>
);

const bookmark = (
  <>
    <svg
      data-pilot-glyph="off"
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="currentColor"
    >
      <path d={bookmarkOutline} />
    </svg>
    <svg
      data-pilot-glyph="on"
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="currentColor"
    >
      <path d={bookmarkFilled} />
    </svg>
  </>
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
    const leadingIcon = specimen.icons === true ? glyph : undefined;
    return (
      <Button
        {...props}
        variant={specimen.variant}
        leadingIcon={specimen.bookmark === true ? bookmark : leadingIcon}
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
      icon={specimen.bookmark === true ? bookmark : glyph}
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
  readonly tooltip?: boolean;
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
  tooltip,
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
      <section aria-label="Square Button and button content">
        {expressiveButtonRows.map((specimens) => (
          <div className="pilot-row" key={specimens[0]?.id}>
            {specimens.map((specimen) => (
              <Specimen key={specimen.id} specimen={specimen} />
            ))}
          </div>
        ))}
        <div className="pilot-stretched">
          <Specimen specimen={stretchedButton} />
        </div>
      </section>
      <section aria-label="Square Icon Button widths and content">
        {expressiveIconRows.map((specimens) => (
          <div className="pilot-row" key={specimens[0]?.id}>
            {specimens.map((specimen) => (
              <Specimen key={specimen.id} specimen={specimen} />
            ))}
          </div>
        ))}
        <Specimen specimen={iconBookmark} />
      </section>
      {tooltip === true ? (
        <section aria-label="Icon Button tooltip">
          <Tooltip type="description">
            <TooltipTrigger
              render={
                <IconButton aria-label={namedTooltip.label} icon={glyph} />
              }
            />
            <TooltipContent className="pilot-tooltip" side="bottom">
              {namedTooltip.text}
            </TooltipContent>
          </Tooltip>
        </section>
      ) : null}
    </>
  );
};
