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
import { createContext, useContext, useId } from "react";
import type { ReactElement, ReactNode } from "react";

import type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";
import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";

export type { DialogOptions } from "../../../core/src/descriptions/dialog/options.js";

const DescriptionId = createContext<string | undefined>(undefined);

interface ChildrenProps {
  readonly children: ReactNode;
}

export interface DialogProps extends DialogOptions, ChildrenProps {
  readonly trigger: ReactNode;
}

export const Dialog = ({
  children,
  trigger,
  ...options
}: DialogProps): ReactElement => {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <div {...dialogParts.root}>
      <FoundationDialog {...options} modal closeOnOutsidePress>
        <DialogTrigger {...dialogParts.trigger}>{trigger}</DialogTrigger>
        <DialogBackdrop {...dialogParts.backdrop} />
        <DialogContent
          {...dialogParts.content}
          keepMounted
          render={(attributes) => (
            <div {...attributes} aria-describedby={descriptionId}>
              <DescriptionId.Provider value={descriptionId}>
                {children}
              </DescriptionId.Provider>
            </div>
          )}
        />
      </FoundationDialog>
    </div>
  );
};

export const DialogHeadline = ({ children }: ChildrenProps): ReactElement => (
  <DialogTitle {...dialogParts.headline}>{children}</DialogTitle>
);

export const DialogBody = ({ children }: ChildrenProps): ReactElement => {
  const id = useContext(DescriptionId);
  return (
    <DialogDescription
      {...dialogParts.body}
      render={(attributes) => (
        <p {...attributes} id={id}>
          {children}
        </p>
      )}
    />
  );
};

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
