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

import type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";
import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";

export type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";

interface ChildrenProps {
  readonly children: ReactNode;
}

export interface DialogPart {
  readonly key: string;
  readonly part: "headline" | "body" | "actions";
  readonly content: ReactNode;
}

export interface DialogProps extends DialogOptions {
  readonly trigger: ReactNode;
  readonly parts: readonly DialogPart[];
}

export const Dialog = ({
  parts,
  trigger,
  ...options
}: DialogProps): ReactElement => {
  const id = useId();
  const lastHeadline = parts.findLastIndex((part) => part.part === "headline");
  const lastBody = parts.findLastIndex((part) => part.part === "body");
  const labelId =
    lastHeadline === -1 ? `${id}-trigger` : `${id}-headline-${lastHeadline}`;
  const descriptionId =
    lastBody === -1 ? undefined : `${id}-description-${lastBody}`;

  return (
    <div {...dialogParts.root}>
      <FoundationDialog {...options} modal closeOnOutsidePress>
        <DialogTrigger
          {...dialogParts.trigger}
          render={(attributes) => (
            <button {...attributes} id={`${id}-trigger`} type="button">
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
              aria-labelledby={labelId}
              aria-describedby={descriptionId}
            >
              {parts.map((part, index) => {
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
                return (
                  <DialogActions key={part.key}>{part.content}</DialogActions>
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

export const DialogActions = ({ children }: ChildrenProps): ReactElement => (
  <div {...dialogParts.actions}>{children}</div>
);

export interface DialogActionProps extends ChildrenProps {
  readonly value?: string;
  readonly "data-agent-confirm"?: string;
}

export const DialogAction = ({
  children,
  value,
  "data-agent-confirm": confirmation,
}: DialogActionProps): ReactElement => (
  <DialogClose
    {...dialogParts.action}
    value={value}
    data-agent-confirm={confirmation}
  >
    {children}
  </DialogClose>
);
