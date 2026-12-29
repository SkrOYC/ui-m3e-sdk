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

import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Menu } from "../../../packages/react/src/menu/index.js";
import type { MenuProps } from "../../../packages/react/src/menu/index.js";
import { iconAttributes, iconPath, menuLabel } from "./shared.js";
import type { FixtureOptions } from "./shared.js";

const renderIcon: MenuProps["icon"] = (item, position) => (
  <svg {...iconAttributes}>
    <path d={iconPath(item, position)} />
  </svg>
);

interface Props extends FixtureOptions {
  readonly onReady?: () => void;
}

export const MenuFixture = ({
  onReady,
  controlled,
  ...options
}: Props): ReactElement => {
  const [open, setOpen] = useState(options.open ?? false);
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    const update = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === "boolean") {
        setOpen(event.detail);
      }
    };
    if (controlled === true) {
      window.addEventListener("menu-fixture-controlled-open", update);
    }
    return () => {
      window.removeEventListener("menu-fixture-controlled-open", update);
    };
  }, [controlled]);

  return (
    <Menu
      label={menuLabel}
      icon={renderIcon}
      {...options}
      open={controlled === true ? open : undefined}
    />
  );
};
