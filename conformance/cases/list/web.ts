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

import { attachListBehavior } from "./behavior.js";
import { renderListChildren } from "./markup.js";
import { listContainerAttributes, listVariants } from "./shared.js";
import type {
  ListControlKind,
  ListIconName,
  ListItemSpec,
  ListKind,
  ListLeading,
  ListSelection,
  ListSpecimen,
  ListTrailing,
  ListVariant,
} from "./shared.js";

const attribute = (element: HTMLElement, name: string): string | undefined => {
  const value = element.getAttribute(name);
  return value === null || value === "" ? undefined : value;
};

const enabled = (element: HTMLElement, name: string): boolean =>
  element.hasAttribute(name) && element.getAttribute(name) !== "false";

const controlKinds: readonly ListControlKind[] = [
  "checkbox",
  "radio",
  "switch",
];

const parseIcon = (value: string): ListIconName | undefined => {
  const name = value.replace(/^icon:/u, "");
  switch (name) {
    case "bookmark":
    case "chevron":
    case "image":
    case "lock":
    case "more":
    case "play":
    case "star": {
      return name;
    }
    default: {
      return undefined;
    }
  }
};

const parseLeading = (value: string | undefined): ListLeading | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (value.startsWith("icon:")) {
    const icon = parseIcon(value);
    return icon === undefined ? undefined : { icon, kind: "icon" };
  }
  if (value.startsWith("avatar:")) {
    return { kind: "avatar", text: value.slice(7) };
  }
  if (value === "image") {
    return { kind: "image" };
  }
  const control = controlKinds.find((kind) => kind === value);
  return control === undefined ? undefined : { kind: control };
};

const parseTrailing = (value: string | undefined): ListTrailing | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (value.startsWith("icon:")) {
    const icon = parseIcon(value);
    return icon === undefined
      ? undefined
      : {
          ...(icon === "chevron" ? { directional: true } : {}),
          icon,
          kind: "icon",
        };
  }
  const control = controlKinds.find((kind) => kind === value);
  return control === undefined ? undefined : { kind: control };
};

const parseLines = (
  host: HTMLElement,
  overline: string | undefined,
  supporting: string | undefined
): 1 | 2 | 3 => {
  const raw = attribute(host, "lines");
  if (raw === "1") {
    return 1;
  }
  if (raw === "2") {
    return 2;
  }
  if (raw === "3") {
    return 3;
  }
  if (overline !== undefined) {
    return 3;
  }
  return supporting === undefined ? 1 : 2;
};

const itemFromHost = (host: HTMLElement, index: number): ListItemSpec => {
  const label = attribute(host, "label") ?? host.textContent?.trim() ?? "";
  const overline = attribute(host, "overline");
  const supporting = attribute(host, "supporting");
  const trailingText = attribute(host, "trailing-text");
  const leading = parseLeading(attribute(host, "leading"));
  const trailing = parseTrailing(attribute(host, "trailing"));
  return {
    ...(enabled(host, "disabled") ? { disabled: true } : {}),
    ...(enabled(host, "dragged") ? { dragged: true } : {}),
    id: attribute(host, "id") ?? `bare-item-${String(index + 1)}`,
    label,
    ...(leading === undefined ? {} : { leading }),
    lines: parseLines(host, overline, supporting),
    ...(overline === undefined ? {} : { overline }),
    ...(enabled(host, "selected") ? { selected: true } : {}),
    ...(supporting === undefined ? {} : { supporting }),
    ...(trailing === undefined ? {} : { trailing }),
    ...(trailingText === undefined ? {} : { trailingText }),
  };
};

const specimenFromHost = (host: HTMLElement): ListSpecimen => {
  const rawVariant = attribute(host, "variant");
  const variant: ListVariant =
    listVariants.find((candidate) => candidate === rawVariant) ?? "standard";
  const rawSelection = attribute(host, "selection");
  const selection: ListSelection =
    rawSelection === "single" || rawSelection === "multi"
      ? rawSelection
      : "none";
  const rawKind = attribute(host, "kind");
  let kind: ListKind;
  if (
    rawKind === "action" ||
    rawKind === "multi-action" ||
    rawKind === "static"
  ) {
    kind = rawKind;
  } else if (rawKind === "select" || selection !== "none") {
    kind = "select";
  } else {
    kind = "static";
  }
  const itemHosts = [
    ...host.querySelectorAll<HTMLElement>(":scope > ui-m3e-list-item"),
  ];
  const items: readonly ListItemSpec[] =
    itemHosts.length > 0
      ? itemHosts.map(itemFromHost)
      : [
          {
            id: `${attribute(host, "list-id") ?? "bare"}-item`,
            label:
              attribute(host, "label") ?? host.textContent?.trim() ?? "Item",
            lines: 1,
          },
        ];
  return {
    id: attribute(host, "list-id") ?? attribute(host, "id") ?? "bare-list",
    items,
    kind,
    label: attribute(host, "label") ?? "List",
    selection,
    variant,
  };
};

const setAttributes = (
  element: HTMLElement,
  attributes: Readonly<Record<string, string | undefined>>
): void => {
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
};

class ListElement extends HTMLElement {
  connectedCallback(): void {
    const itemHosts = this.querySelectorAll(":scope > ui-m3e-list-item");
    if (itemHosts.length > 0) {
      const specimen = specimenFromHost(this);
      setAttributes(this, listContainerAttributes(specimen));
      this.innerHTML = renderListChildren(specimen);
    }
    attachListBehavior(this);
  }
}

const tagName = "ui-m3e-list";

if (
  typeof customElements !== "undefined" &&
  customElements.get(tagName) === undefined
) {
  customElements.define(tagName, ListElement);
}
