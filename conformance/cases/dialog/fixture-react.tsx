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

import { useEffect } from "react";
import type { ReactElement } from "react";

import {
  Dialog,
  DialogAction,
} from "../../../packages/react/src/dialog/index.js";
import { body, confirmation, headline, triggerLabel } from "./shared.js";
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
  ...options
}: Props): ReactElement => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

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
