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

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- The list host is a custom element shared across Launch Frameworks. */

import type { JSX } from "react";
import { createElement } from "react";

import {
  actionButtonAttributes,
  initialTabStop,
  listContainerAttributes,
  listIconPaths,
  listItemBaseAttributes,
  listRowAttributes,
  multiActionButtonAttributes,
  multiActionPrimaryAttributes,
  selectOptionAttributes,
} from "./shared.js";
import type {
  ListControlKind,
  ListIconName,
  ListItemSpec,
  ListLeading,
  ListSpecimen,
  ListTrailing,
} from "./shared.js";

const normalize = (
  attributes: Readonly<Record<string, string | undefined>>
): Record<string, string | number> => {
  const next: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined || key === "disabled") {
      continue;
    }
    if (key === "tabindex") {
      next.tabIndex = value === "0" ? 0 : -1;
    } else {
      next[key] = value;
    }
  }
  return next;
};

const Control = ({ kind }: { readonly kind: ListControlKind }): JSX.Element => {
  let content: JSX.Element;
  if (kind === "checkbox") {
    content = (
      <span data-ui-m3e="list-control-box">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 18 18">
          <path
            data-ui-m3e="list-control-glyph"
            d="M3.6 9L7.2 12.6L14.4 5.4"
            pathLength="1"
          />
        </svg>
      </span>
    );
  } else if (kind === "radio") {
    content = (
      <span data-ui-m3e="list-control-box">
        <span data-ui-m3e="list-control-dot" />
      </span>
    );
  } else {
    content = (
      <span data-ui-m3e="list-control-track">
        <span data-ui-m3e="list-control-thumb" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      data-control={kind}
      data-ui-m3e="list-selection-control"
    >
      {content}
    </span>
  );
};

const Icon = ({
  directional = false,
  name,
  part,
}: {
  readonly directional?: boolean;
  readonly name: ListIconName;
  readonly part: "leading" | "trailing";
}): JSX.Element => (
  <span
    aria-hidden="true"
    {...(directional ? { "data-list-directional": "true" } : {})}
    data-ui-m3e={
      part === "leading" ? "list-leading-icon" : "list-trailing-icon"
    }
  >
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <path d={listIconPaths[name]} />
    </svg>
  </span>
);

const Leading = ({
  leading,
}: {
  readonly leading: ListLeading;
}): JSX.Element => {
  if (leading.kind === "icon") {
    return <Icon name={leading.icon} part="leading" />;
  }
  if (leading.kind === "avatar") {
    return (
      <span aria-hidden="true" data-ui-m3e="list-leading-avatar">
        {leading.text}
      </span>
    );
  }
  if (leading.kind === "image") {
    return (
      <span aria-hidden="true" data-ui-m3e="list-leading-image">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d={listIconPaths.image} />
        </svg>
      </span>
    );
  }
  return <Control kind={leading.kind} />;
};

const Trailing = ({
  trailing,
}: {
  readonly trailing: ListTrailing;
}): JSX.Element =>
  trailing.kind === "icon" ? (
    <Icon
      directional={trailing.directional === true}
      name={trailing.icon}
      part="trailing"
    />
  ) : (
    <Control kind={trailing.kind} />
  );

const itemParts = (item: ListItemSpec, interactive: boolean): JSX.Element[] => {
  const parts: JSX.Element[] = [];
  if (item.leading !== undefined) {
    parts.push(
      <span data-ui-m3e="list-leading" key="leading">
        <Leading leading={item.leading} />
      </span>
    );
  }
  parts.push(
    <span data-ui-m3e="list-content" key="content">
      {item.overline !== undefined && (
        <span data-ui-m3e="list-overline">{item.overline}</span>
      )}
      <span data-ui-m3e="list-label">{item.label}</span>
      {item.supporting !== undefined && (
        <span data-ui-m3e="list-supporting">{item.supporting}</span>
      )}
    </span>
  );
  if (item.trailingText !== undefined || item.trailing !== undefined) {
    parts.push(
      <span data-ui-m3e="list-trailing" key="trailing">
        {item.trailingText !== undefined && (
          <span data-ui-m3e="list-trailing-text">{item.trailingText}</span>
        )}
        {item.trailing !== undefined && <Trailing trailing={item.trailing} />}
      </span>
    );
  }
  if (interactive) {
    parts.push(
      <span
        aria-hidden="true"
        data-ui-m3e="list-state-layer"
        key="state-layer"
      />
    );
  }
  return parts;
};

const itemsFor = (
  specimen: ListSpecimen,
  tabStop: string | undefined
): JSX.Element[] =>
  specimen.items.flatMap((item) => {
    const nodes: JSX.Element[] = [];
    if (specimen.kind === "static") {
      nodes.push(
        <div
          {...normalize(listItemBaseAttributes(item))}
          key={item.id}
          role="listitem"
        >
          {itemParts(item, false)}
        </div>
      );
    } else if (specimen.kind === "select") {
      nodes.push(
        <button
          {...normalize(selectOptionAttributes(specimen, item, tabStop))}
          disabled={item.disabled === true}
          key={item.id}
          type="button"
        >
          {itemParts(item, true)}
        </button>
      );
    } else if (specimen.kind === "action") {
      nodes.push(
        <div {...normalize(listRowAttributes(item))} key={item.id}>
          <button
            {...normalize(actionButtonAttributes(specimen, item, tabStop))}
            disabled={item.disabled === true}
            type="button"
          >
            {itemParts(item, true)}
          </button>
        </div>
      );
    } else {
      nodes.push(
        <div {...normalize(listRowAttributes(item))} key={item.id}>
          <div {...normalize(listItemBaseAttributes(item))}>
            <button
              {...normalize(
                multiActionPrimaryAttributes(specimen, item, tabStop)
              )}
              disabled={item.disabled === true}
              type="button"
            >
              {itemParts(item, true)}
            </button>
            <span data-ui-m3e="list-actions">
              {(item.actions ?? []).map((action) => (
                <button
                  {...normalize(
                    multiActionButtonAttributes(specimen, item, action, tabStop)
                  )}
                  disabled={action.disabled === true || item.disabled === true}
                  key={action.id}
                  type="button"
                >
                  <Icon name={action.icon} part="trailing" />
                </button>
              ))}
            </span>
          </div>
        </div>
      );
    }
    if (item.dividerAfter === true) {
      nodes.push(
        <div
          aria-hidden="true"
          data-ui-m3e="list-divider"
          key={`${item.id}-divider`}
          role="presentation"
        />
      );
    }
    return nodes;
  });

export const List = ({
  specimen,
}: {
  readonly specimen: ListSpecimen;
}): JSX.Element => {
  const tabStop = initialTabStop(specimen);
  return createElement(
    "ui-m3e-list",
    normalize(listContainerAttributes(specimen)),
    ...itemsFor(specimen, tabStop)
  );
};
