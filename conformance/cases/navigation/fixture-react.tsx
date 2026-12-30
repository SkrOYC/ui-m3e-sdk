/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { JSX } from "react";
import { useEffect, useState } from "react";

import type { NavigationOptions } from "../../../packages/core/src/behaviors/navigation/navigation.js";
import { Navigation } from "../../../packages/react/src/navigation/index.js";
import type { NavigationScenario } from "./shared.js";
import {
  closeLabel,
  confirmation,
  drawerId,
  drawerLabel,
  expandedLabel,
  fixtureOptions,
  navigationLabel,
  openLabel,
} from "./shared.js";

interface Props extends NavigationOptions {
  readonly scenario?: NavigationScenario;
  readonly onReady?: () => void;
}

interface HeaderProps {
  readonly scenario: NavigationScenario;
  readonly expanded: boolean;
  readonly toggle: () => void;
}

const Header = ({ scenario, expanded, toggle }: HeaderProps): JSX.Element => (
  <>
    {scenario === "standard" ? (
      <button
        type="button"
        aria-label="Toggle rail"
        aria-expanded={expanded}
        onClick={toggle}
      >
        ☰
      </button>
    ) : (
      <button type="button" data-close-nav="" aria-label={closeLabel}>
        ×
      </button>
    )}
    <button type="button" data-compose="" aria-label="Compose">
      <span aria-hidden="true">+</span>
      <span data-compose-label="">Compose</span>
    </button>
  </>
);

export const NavigationFixture = ({
  scenario = "default",
  onReady,
  onValueChange,
}: Props): JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  const [expanded, setExpanded] = useState(false);
  const options = fixtureOptions(scenario);
  const [value, setValue] = useState("home");
  if (scenario === "paired") {
    const select: NavigationOptions["onValueChange"] = (next, details) => {
      onValueChange?.(next, details);
      if (!details.canceled) {
        setValue(next);
      }
    };
    return (
      <>
        <Navigation
          {...options}
          label={navigationLabel}
          value={value}
          onValueChange={select}
          header={
            <button
              type="button"
              data-open-nav=""
              aria-label={openLabel}
              aria-haspopup="dialog"
              aria-controls={drawerId}
            >
              ☰
            </button>
          }
        />
        <dialog
          id={drawerId}
          data-ui-m3e="navigation-modal"
          aria-label={drawerLabel}
        >
          <Navigation
            destinations={options.destinations}
            layout="expanded-rail"
            label={expandedLabel}
            value={value}
            onValueChange={select}
            header={
              <button type="button" data-close-nav="" aria-label={closeLabel}>
                ×
              </button>
            }
          />
        </dialog>
      </>
    );
  }
  const standardLayout = expanded ? "expanded-rail" : "rail";
  const toggle = (): void => {
    setExpanded(!expanded);
  };
  return (
    <Navigation
      data-agent-confirm={confirmation}
      {...options}
      layout={scenario === "standard" ? standardLayout : options.layout}
      header={
        scenario === "standard" || scenario === "modal" ? (
          <Header scenario={scenario} expanded={expanded} toggle={toggle} />
        ) : undefined
      }
      label={navigationLabel}
      onValueChange={onValueChange}
    />
  );
};
