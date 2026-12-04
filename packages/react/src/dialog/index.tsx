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

"use client";

import type { DialogOptions } from "@ui-m3e-sdk/core/descriptions/dialog";
import {
  dialogParts,
  dialogRole,
  dialogRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/dialog";
import {
  Dialog as FoundationDialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { useId } from "react";
import type { ReactElement, ReactNode } from "react";

export type { DialogOptions } from "@ui-m3e-sdk/core/descriptions/dialog";

interface ChildrenProps {
  readonly children: ReactNode;
}

export interface DialogPart {
  readonly key: string;
  readonly part:
    | "headline"
    | "body"
    | "hero-icon"
    | "scroll-body"
    | "actions"
    | "stacked-actions";
  readonly content: ReactNode;
}

export interface DialogHeaderPart {
  readonly key: string;
  readonly part: "header";
  readonly content: ReactNode;
  readonly start: ReactNode;
  readonly end: ReactNode;
}

export interface DialogDividerPart {
  readonly key: string;
  readonly part: "divider";
}

export interface DialogProps extends DialogOptions {
  readonly trigger: ReactNode;
  readonly parts: readonly (
    | DialogPart
    | DialogHeaderPart
    | DialogDividerPart
  )[];
}

export const Dialog = ({
  parts,
  trigger,
  form,
  triggerLabel,
  ...options
}: DialogProps): ReactElement => {
  const id = useId();
  const lastHeadline = parts.findLastIndex(
    (part) => part.part === "headline" || part.part === "header"
  );
  const lastBody = parts.findLastIndex((part) => part.part === "body");
  const labelId =
    lastHeadline === -1 ? `${id}-trigger` : `${id}-headline-${lastHeadline}`;
  const descriptionId =
    lastBody === -1 ? undefined : `${id}-description-${lastBody}`;

  return (
    <div {...dialogRootAttributes(form)}>
      <FoundationDialog
        {...options}
        modal
        closeOnOutsidePress={form !== "alert"}
      >
        <DialogTrigger
          {...dialogParts.trigger}
          render={(attributes) => (
            <button
              {...attributes}
              id={`${id}-trigger`}
              type="button"
              aria-label={triggerLabel}
            >
              {trigger}
            </button>
          )}
        />
        <DialogBackdrop {...dialogParts.backdrop} />
        <DialogContent
          {...dialogParts.content}
          keepMounted
          render={(attributes) => (
            <div
              {...attributes}
              role={dialogRole(form)}
              aria-labelledby={labelId}
              aria-describedby={descriptionId}
            >
              {parts.map((part, index) => {
                if (part.part === "header") {
                  return (
                    <header key={part.key} {...dialogParts.header}>
                      {part.start}
                      <DialogHeadline id={`${id}-headline-${index}`}>
                        {part.content}
                      </DialogHeadline>
                      {part.end}
                    </header>
                  );
                }
                if (part.part === "headline") {
                  return (
                    <DialogHeadline
                      key={part.key}
                      id={`${id}-headline-${index}`}
                    >
                      {part.content}
                    </DialogHeadline>
                  );
                }
                if (part.part === "body") {
                  return (
                    <DialogBody
                      key={part.key}
                      id={`${id}-description-${index}`}
                    >
                      {part.content}
                    </DialogBody>
                  );
                }
                if (part.part === "hero-icon") {
                  return (
                    <span key={part.key} {...dialogParts.heroIcon} aria-hidden>
                      {part.content}
                    </span>
                  );
                }
                if (part.part === "divider") {
                  return <hr key={part.key} {...dialogParts.divider} />;
                }
                if (part.part === "scroll-body") {
                  return (
                    <section
                      key={part.key}
                      {...dialogParts.scrollBody}
                      aria-labelledby={labelId}
                      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                      tabIndex={0}
                    >
                      {part.content}
                    </section>
                  );
                }
                return (
                  <DialogActions
                    key={part.key}
                    stacked={part.part === "stacked-actions"}
                  >
                    {part.content}
                  </DialogActions>
                );
              })}
            </div>
          )}
        />
      </FoundationDialog>
    </div>
  );
};

export const DialogHeadline = ({
  children,
  id,
}: ChildrenProps & { readonly id?: string }): ReactElement => (
  <DialogTitle
    {...dialogParts.headline}
    render={(attributes) => (
      <h2 {...attributes} {...(id === undefined ? {} : { id })}>
        {children}
      </h2>
    )}
  />
);

export const DialogBody = ({
  children,
  id,
}: ChildrenProps & { readonly id?: string }): ReactElement => (
  <DialogDescription
    {...dialogParts.body}
    render={(attributes) => (
      <p {...attributes} {...(id === undefined ? {} : { id })}>
        {children}
      </p>
    )}
  />
);

export const DialogActions = ({
  children,
  stacked,
}: ChildrenProps & { readonly stacked?: boolean }): ReactElement => (
  <div
    {...dialogParts.actions}
    data-stacked={stacked === true ? "true" : undefined}
  >
    {children}
  </div>
);

export interface DialogActionProps extends ChildrenProps {
  readonly value?: string;
  readonly "aria-label"?: string;
  readonly "data-agent-confirm"?: string;
}

export const DialogAction = ({
  children,
  value,
  "aria-label": label,
  "data-agent-confirm": confirmation,
}: DialogActionProps): ReactElement => (
  <DialogClose
    {...dialogParts.action}
    value={value}
    aria-label={label}
    data-agent-confirm={confirmation}
  >
    {children}
  </DialogClose>
);
