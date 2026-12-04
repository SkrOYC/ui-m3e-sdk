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

import type { DialogOptions } from "@ui-m3e-sdk/core/descriptions/dialog";
import {
  dialogParts,
  dialogRole,
  dialogRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/dialog";
import { alertDialog, dialog } from "@ui-sdk/core/dialog";

import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface DialogAction {
  readonly label: string;
  readonly value?: string;
  readonly "aria-label"?: string;
  readonly "data-agent-confirm"?: string;
}

export type DialogAnatomyPart =
  | { readonly part: "headline" | "body" | "hero-icon"; readonly text: string }
  | { readonly part: "divider" }
  | { readonly part: "scroll-body"; readonly children: readonly MarkupNode[] }
  | {
      readonly part: "actions" | "stacked-actions";
      readonly actions: readonly DialogAction[];
    }
  | {
      readonly part: "header";
      readonly text: string;
      readonly start: DialogAction | MarkupElement;
      readonly end: DialogAction | MarkupElement;
    };

export interface DialogProps extends Pick<
  DialogOptions,
  "open" | "defaultOpen" | "dismissible" | "form" | "triggerLabel"
> {
  readonly id: string;
  readonly trigger: string;
  readonly parts: readonly DialogAnatomyPart[];
}

interface Instance {
  readonly part: (
    slot:
      | "trigger"
      | "backdrop"
      | "content"
      | "title"
      | "description"
      | "close",
    props?: { readonly value?: string; readonly keepMounted?: boolean }
  ) => Parameters<typeof foundationPartAttributes>[0];
  readonly destroy: () => void;
}
type DialogTag = "ui-dialog" | "ui-alert-dialog";

interface AnatomyContext {
  readonly instance: Instance;
  readonly tag: DialogTag;
  readonly lastHeadline: number;
  readonly lastBody: number;
  readonly descriptionIndex: number;
  readonly dialogId: string;
  readonly labelId: string | undefined;
}

const actionMarkup = (
  { instance, tag }: Pick<AnatomyContext, "instance" | "tag">,
  action: DialogAction
): MarkupElement => ({
  tag: `${tag}-close`,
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
        "aria-label": action["aria-label"],
        "data-agent-confirm": action["data-agent-confirm"],
      },
      children: [action.label],
    },
  ],
});

const textMarkup = (
  { instance, tag, lastHeadline, lastBody, dialogId }: AnatomyContext,
  part: "headline" | "body",
  text: string,
  index: number
): MarkupElement => {
  const headline = part === "headline";
  const slot = headline ? "title" : "description";
  const isLast = index === (headline ? lastHeadline : lastBody);
  const attributes = foundationPartAttributes(instance.part(slot));
  const nativeTag = headline ? "h2" : "p";

  return {
    tag: isLast ? `${tag}-${slot}` : nativeTag,
    attributes: {
      ...attributes,
      ...dialogParts[part],
      id: isLast
        ? attributes.id
        : `${dialogId}-${headline ? "headline" : "description"}-${index}`,
      role: headline ? "heading" : "paragraph",
      "aria-level": headline ? "2" : undefined,
    },
    children: [text],
  };
};

const anatomyMarkup = (
  context: AnatomyContext,
  part: DialogAnatomyPart,
  index: number
): MarkupElement => {
  if ("actions" in part) {
    return {
      tag: "div",
      attributes: {
        ...dialogParts.actions,
        "data-stacked": part.part === "stacked-actions" ? "true" : undefined,
      },
      children: part.actions.map((action) => actionMarkup(context, action)),
    };
  }
  if (part.part === "header") {
    return {
      tag: "header",
      attributes: dialogParts.header,
      children: [
        "label" in part.start ? actionMarkup(context, part.start) : part.start,
        textMarkup(context, "headline", part.text, index),
        "label" in part.end ? actionMarkup(context, part.end) : part.end,
      ],
    };
  }
  if (part.part === "hero-icon") {
    return {
      tag: "span",
      attributes: { ...dialogParts.heroIcon, "aria-hidden": "true" },
      children: [part.text],
    };
  }
  if (part.part === "divider") {
    return { tag: "hr", attributes: dialogParts.divider };
  }
  if (part.part === "scroll-body") {
    return {
      tag: "section",
      attributes: {
        ...dialogParts.scrollBody,
        "aria-labelledby": context.labelId,
        tabindex: "0",
      },
      children:
        index === context.descriptionIndex
          ? [
              {
                tag: `${context.tag}-description`,
                attributes: {
                  ...foundationPartAttributes(
                    context.instance.part("description")
                  ),
                  role: "paragraph",
                },
                children: part.children,
              },
            ]
          : part.children,
    };
  }

  return textMarkup(context, part.part, part.text, index);
};

export const dialogMarkup = ({
  id,
  trigger,
  parts,
  open,
  defaultOpen,
  dismissible,
  form,
  triggerLabel,
}: DialogProps): MarkupElement => {
  const state = { id, open, defaultOpen, dismissible };
  const alert = form === "alert";
  const tag = alert ? "ui-alert-dialog" : "ui-dialog";
  const instance: Instance = alert
    ? alertDialog(state)
    : dialog({ ...state, modal: true, closeOnOutsidePress: true });

  try {
    const lastBody = parts.findLastIndex((part) => part.part === "body");
    const lastScrollBody = parts.findLastIndex(
      (part) => part.part === "scroll-body"
    );
    const descriptionIndex =
      lastBody === -1 && alert ? lastScrollBody : lastBody;
    const lastHeadline = parts.findLastIndex(
      (part) => part.part === "headline" || part.part === "header"
    );
    const labelAttributes = foundationPartAttributes(
      instance.part(lastHeadline === -1 ? "trigger" : "title")
    );
    const bodyAttributes =
      descriptionIndex === -1
        ? undefined
        : foundationPartAttributes(instance.part("description"));
    const anatomy = {
      instance,
      tag,
      lastHeadline,
      lastBody,
      descriptionIndex,
      dialogId: id,
      labelId: labelAttributes.id,
    } satisfies AnatomyContext;

    return {
      tag,
      attributes: {
        ...dialogRootAttributes(form),
        "data-ui-m3e-dialog-initial-open":
          (open ?? defaultOpen) === true ? "" : undefined,
        id,
        modal: alert ? undefined : "true",
        "close-on-outside-press": alert ? undefined : "true",
        open: open === undefined ? undefined : String(open),
        "default-open":
          defaultOpen === undefined ? undefined : String(defaultOpen),
        dismissible:
          dismissible === undefined ? undefined : String(dismissible),
      },
      children: [
        ...((open ?? defaultOpen) === true
          ? [
              {
                tag: "ui-m3e-dialog-adoption",
                attributes: { hidden: "", inert: "" },
              },
            ]
          : []),
        {
          tag: `${tag}-trigger`,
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
                "aria-label": triggerLabel,
              },
              children: [trigger],
            },
          ],
        },
        {
          tag: `${tag}-backdrop`,
          attributes: {
            ...foundationPartAttributes(instance.part("backdrop")),
            ...dialogParts.backdrop,
          },
        },
        {
          tag: `${tag}-content`,
          attributes: {
            ...foundationPartAttributes(
              instance.part("content", { keepMounted: true })
            ),
            ...dialogParts.content,
            role: dialogRole(form),
            "aria-labelledby": labelAttributes.id,
            "aria-describedby": bodyAttributes?.id,
            "keep-mounted": "",
          },
          children: parts.map((part, index) =>
            anatomyMarkup(anatomy, part, index)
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
