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

import {
  Dialog,
  DialogAction,
} from "../../../packages/react/src/dialog/index.js";
import {
  alertBody,
  alertHeadline,
  alertTrigger,
  body,
  confirmation,
  discardActions,
  discardBody,
  discardHeadline,
  discardTrigger,
  editorFields,
  editorHeadline,
  editorTrigger,
  headline,
  joinLabel,
  leaveLabel,
  resetEditorDraft,
  scrollChoices,
  scrollHeadline,
  scrollTrigger,
  triggerLabel,
} from "./shared.js";
import type { FixtureOptions } from "./shared.js";

interface Props extends FixtureOptions {
  readonly onReady?: () => void;
}

export const DialogFixture = ({
  onReady,
  omitBody,
  multipleBodies,
  omitHeadline,
  multipleHeadlines,
  directBody: _directBody,
  example,
  controlled,
  ...options
}: Props): ReactElement => {
  const [editorOpen, setEditorOpen] = useState(options.defaultOpen ?? false);
  const [controlledOpen, setControlledOpen] = useState(options.open ?? false);
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  useEffect(() => {
    const update = (event: Event): void => {
      if (event instanceof CustomEvent && typeof event.detail === "boolean") {
        setControlledOpen(event.detail);
      }
    };
    if (controlled === true) {
      window.addEventListener("dialog-fixture-controlled-open", update);
    }
    return () => {
      window.removeEventListener("dialog-fixture-controlled-open", update);
    };
  }, [controlled]);

  if (example === "acknowledge") {
    return (
      <Dialog
        {...options}
        form="alert"
        trigger={alertTrigger}
        parts={[
          { key: "headline", part: "headline", content: alertHeadline },
          { key: "body", part: "body", content: alertBody },
          {
            key: "actions",
            part: "actions",
            content: <DialogAction value="acknowledged">OK</DialogAction>,
          },
        ]}
      />
    );
  }
  if (example === "scroll-alert") {
    return (
      <Dialog
        {...options}
        open={controlled === true ? controlledOpen : undefined}
        form="alert"
        trigger={alertTrigger}
        parts={[
          { key: "headline", part: "headline", content: alertHeadline },
          { key: "message", part: "scroll-body", content: alertBody },
          {
            key: "actions",
            part: "actions",
            content: <DialogAction value="cancel">Cancel</DialogAction>,
          },
        ]}
      />
    );
  }
  if (example === "scroll") {
    return (
      <Dialog
        {...options}
        trigger={scrollTrigger}
        parts={[
          { key: "icon", part: "hero-icon", content: "✦" },
          { key: "headline", part: "headline", content: scrollHeadline },
          { key: "divider", part: "divider" },
          {
            key: "choices",
            part: "scroll-body",
            content: scrollChoices.map((choice) => (
              <label className="dialog-choice" key={choice}>
                <input
                  type="radio"
                  name="network"
                  value={choice}
                  defaultChecked={choice === scrollChoices[0]}
                />
                {choice}
              </label>
            )),
          },
          {
            key: "actions",
            part: "stacked-actions",
            content: (
              <>
                <DialogAction value="join">{joinLabel}</DialogAction>
                <DialogAction value="leave">{leaveLabel}</DialogAction>
              </>
            ),
          },
        ]}
      />
    );
  }
  if (example === "editor") {
    return (
      <Dialog
        form="adaptive"
        open={editorOpen}
        onOpenChange={(open, details) => {
          options.onOpenChange?.(open, details);
          if (!details.canceled) {
            setEditorOpen(open);
          }
        }}
        trigger={editorTrigger}
        parts={[
          {
            key: "header",
            part: "header",
            content: editorHeadline,
            start: (
              <Dialog
                form="alert"
                trigger="×"
                triggerLabel={discardTrigger}
                onOpenChange={(open, details) => {
                  if (!open && details.returnValue === "discard") {
                    resetEditorDraft(document);
                    setEditorOpen(false);
                  }
                }}
                parts={[
                  {
                    key: "headline",
                    part: "headline",
                    content: discardHeadline,
                  },
                  { key: "body", part: "body", content: discardBody },
                  {
                    key: "actions",
                    part: "actions",
                    content: discardActions.map(({ label, value }) => (
                      <DialogAction key={value} value={value}>
                        {label}
                      </DialogAction>
                    )),
                  },
                ]}
              />
            ),
            end: <DialogAction value="save">Save</DialogAction>,
          },
          { key: "divider", part: "divider" },
          {
            key: "fields",
            part: "scroll-body",
            content: (
              <form data-dialog-draft="">
                {editorFields.map((field) => (
                  <label className="dialog-field" key={field}>
                    {field}
                    <input type="text" />
                  </label>
                ))}
              </form>
            ),
          },
        ]}
      />
    );
  }

  return (
    <Dialog
      trigger={triggerLabel}
      {...options}
      parts={[
        ...(omitHeadline === true
          ? []
          : [
              { key: "headline", part: "headline" as const, content: headline },
            ]),
        ...(multipleHeadlines === true
          ? [
              {
                key: "extra-headline",
                part: "headline" as const,
                content: "Additional heading",
              },
            ]
          : []),
        ...(omitBody === true
          ? []
          : [{ key: "body", part: "body" as const, content: body }]),
        ...(multipleBodies === true
          ? [
              {
                key: "extra-body",
                part: "body" as const,
                content: "Additional context.",
              },
            ]
          : []),
        {
          key: "actions",
          part: "actions",
          content: (
            <>
              <DialogAction value="cancel">Cancel</DialogAction>
              <DialogAction value="share" data-agent-confirm={confirmation}>
                Share
              </DialogAction>
            </>
          ),
        },
      ]}
    />
  );
};
