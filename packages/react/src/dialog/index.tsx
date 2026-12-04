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
  AlertDialog as FoundationAlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import {
  Dialog as FoundationDialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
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

const AlertContext = createContext(false);

export const Dialog = ({
  parts,
  trigger,
  form,
  triggerLabel,
  ...options
}: DialogProps): ReactElement => {
  const id = useId();
  const [initiallyOpen, setInitiallyOpen] = useState(
    () => options.open ?? options.defaultOpen ?? false
  );
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    let observer: MutationObserver | undefined;
    if (initiallyOpen && root !== null) {
      if (
        root.querySelector(
          ':scope > [data-ui-m3e="dialog-content"][data-closed]'
        ) === null
      ) {
        observer = new MutationObserver((records) => {
          if (
            records.some(
              ({ target, oldValue }) =>
                target instanceof HTMLElement &&
                target.parentElement === root &&
                target.dataset.uiM3e === "dialog-content" &&
                (oldValue !== null || Object.hasOwn(target.dataset, "closed"))
            )
          ) {
            setInitiallyOpen(false);
          }
        });
        observer.observe(root, {
          subtree: true,
          attributes: true,
          attributeOldValue: true,
          attributeFilter: ["data-closed"],
        });
      } else {
        setInitiallyOpen(false);
      }
    }
    return () => {
      observer?.disconnect();
    };
  }, [initiallyOpen]);
  const lastHeadline = parts.findLastIndex(
    (part) => part.part === "headline" || part.part === "header"
  );
  const lastBody = parts.findLastIndex((part) => part.part === "body");
  const lastScrollBody = parts.findLastIndex(
    (part) => part.part === "scroll-body"
  );
  const descriptionIndex =
    lastBody === -1 && form === "alert" ? lastScrollBody : lastBody;
  const alert = form === "alert";
  const Root = alert ? FoundationAlertDialog : FoundationDialog;
  const Trigger = alert ? AlertDialogTrigger : DialogTrigger;
  const Backdrop = alert ? AlertDialogBackdrop : DialogBackdrop;
  const Content = alert ? AlertDialogContent : DialogContent;
  const labelId =
    lastHeadline === -1 ? `${id}-trigger` : `${id}-headline-${lastHeadline}`;
  const descriptionId =
    descriptionIndex === -1
      ? undefined
      : `${id}-description-${descriptionIndex}`;

  return (
    <div
      {...dialogRootAttributes(form)}
      ref={rootRef}
      data-ui-m3e-dialog-initial-open={initiallyOpen ? "" : undefined}
    >
      <AlertContext.Provider value={alert}>
        <Root
          {...options}
          {...(alert ? {} : { modal: true, closeOnOutsidePress: true })}
        >
          <Trigger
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
          <Backdrop {...dialogParts.backdrop} />
          <Content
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
                      <span
                        key={part.key}
                        {...dialogParts.heroIcon}
                        aria-hidden
                      >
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
                        {index === descriptionIndex ? (
                          <div id={descriptionId}>{part.content}</div>
                        ) : (
                          part.content
                        )}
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
        </Root>
      </AlertContext.Provider>
    </div>
  );
};

export const DialogHeadline = ({
  children,
  id,
}: ChildrenProps & { readonly id?: string }): ReactElement => {
  const Title = useContext(AlertContext) ? AlertDialogTitle : DialogTitle;
  return (
    <Title
      {...dialogParts.headline}
      render={(attributes) => (
        <h2 {...attributes} {...(id === undefined ? {} : { id })}>
          {children}
        </h2>
      )}
    />
  );
};

export const DialogBody = ({
  children,
  id,
}: ChildrenProps & { readonly id?: string }): ReactElement => {
  const Description = useContext(AlertContext)
    ? AlertDialogDescription
    : DialogDescription;
  return (
    <Description
      {...dialogParts.body}
      render={(attributes) => (
        <p {...attributes} {...(id === undefined ? {} : { id })}>
          {children}
        </p>
      )}
    />
  );
};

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
}: DialogActionProps): ReactElement => {
  const Close = useContext(AlertContext) ? AlertDialogClose : DialogClose;
  return (
    <Close
      {...dialogParts.action}
      value={value}
      aria-label={label}
      data-agent-confirm={confirmation}
    >
      {children}
    </Close>
  );
};
