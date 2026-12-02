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

import { dialog } from "@ui-sdk/core/dialog";

import type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";
import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";
import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement } from "../server/markup.js";

export interface DialogAction {
  readonly label: string;
  readonly value?: string;
  readonly "data-agent-confirm"?: string;
}

export type DialogAnatomyPart =
  | { readonly part: "headline" | "body"; readonly text: string }
  | { readonly part: "actions"; readonly actions: readonly DialogAction[] };

export interface DialogProps extends Pick<
  DialogOptions,
  "open" | "defaultOpen" | "dismissible"
> {
  readonly id: string;
  readonly trigger: string;
  readonly parts: readonly DialogAnatomyPart[];
}

type Instance = ReturnType<typeof dialog>;

const actionMarkup = (
  instance: Instance,
  action: DialogAction
): MarkupElement => ({
  tag: "ui-dialog-close",
  attributes: {
    "data-ui-m3e": "dialog-action-wrapper",
    "data-ui-m3e-wrapper": "",
    value: action.value,
  },
  children: [
    {
      tag: "button",
      attributes: {
        ...foundationPartAttributes(
          instance.part("close", { value: action.value })
        ),
        ...dialogParts.action,
        "data-agent-confirm": action["data-agent-confirm"],
      },
      children: [action.label],
    },
  ],
});

const anatomyMarkup = (
  instance: Instance,
  part: DialogAnatomyPart,
  index: number,
  lastHeadline: number,
  lastBody: number,
  dialogId: string
): MarkupElement => {
  if (part.part === "actions") {
    return {
      tag: "div",
      attributes: dialogParts.actions,
      children: part.actions.map((action) => actionMarkup(instance, action)),
    };
  }

  const slot = part.part === "headline" ? "title" : "description";
  let tag = `ui-dialog-${slot}`;
  if (part.part === "headline" && index !== lastHeadline) {
    tag = "h2";
  } else if (part.part === "body" && index !== lastBody) {
    tag = "p";
  }
  return {
    tag,
    attributes: {
      ...foundationPartAttributes(instance.part(slot)),
      ...dialogParts[part.part],
      ...(part.part === "body" && index !== lastBody
        ? { id: `${dialogId}-description-${index}` }
        : {}),
      ...(part.part === "headline" && index !== lastHeadline
        ? { id: `${dialogId}-headline-${index}` }
        : {}),
      role: part.part === "headline" ? "heading" : "paragraph",
      "aria-level": part.part === "headline" ? "2" : undefined,
    },
    children: [part.text],
  };
};

export const dialogMarkup = ({
  id,
  trigger,
  parts,
  open,
  defaultOpen,
  dismissible,
}: DialogProps): MarkupElement => {
  const instance = dialog({
    id,
    open,
    defaultOpen,
    dismissible,
    modal: true,
    closeOnOutsidePress: true,
  });

  try {
    const lastBody = parts.findLastIndex((part) => part.part === "body");
    const lastHeadline = parts.findLastIndex(
      (part) => part.part === "headline"
    );
    const labelAttributes = foundationPartAttributes(
      instance.part(lastHeadline === -1 ? "trigger" : "title")
    );
    const bodyAttributes =
      lastBody === -1
        ? undefined
        : foundationPartAttributes(instance.part("description"));

    return {
      tag: "ui-dialog",
      attributes: {
        ...dialogParts.root,
        id,
        modal: "true",
        "close-on-outside-press": "true",
        open: open === undefined ? undefined : String(open),
        "default-open":
          defaultOpen === undefined ? undefined : String(defaultOpen),
        dismissible:
          dismissible === undefined ? undefined : String(dismissible),
      },
      children: [
        {
          tag: "ui-dialog-trigger",
          attributes: {
            "data-ui-m3e": "dialog-trigger-wrapper",
            "data-ui-m3e-wrapper": "",
          },
          children: [
            {
              tag: "button",
              attributes: {
                ...foundationPartAttributes(instance.part("trigger")),
                ...dialogParts.trigger,
              },
              children: [trigger],
            },
          ],
        },
        {
          tag: "ui-dialog-backdrop",
          attributes: {
            ...foundationPartAttributes(instance.part("backdrop")),
            ...dialogParts.backdrop,
          },
        },
        {
          tag: "ui-dialog-content",
          attributes: {
            ...foundationPartAttributes(
              instance.part("content", { keepMounted: true })
            ),
            ...dialogParts.content,
            "aria-labelledby": labelAttributes.id,
            "aria-describedby": bodyAttributes?.id,
            "keep-mounted": "",
          },
          children: parts.map((part, index) =>
            anatomyMarkup(instance, part, index, lastHeadline, lastBody, id)
          ),
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderDialog = (props: DialogProps): string =>
  renderMarkup(dialogMarkup(props));
