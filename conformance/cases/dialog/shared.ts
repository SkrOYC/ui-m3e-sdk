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

import type { DialogOptions } from "../../../packages/core/src/descriptions/dialog/options.js";
import type { DialogAnatomyPart } from "../../../packages/web/src/dialog/server.js";

export const triggerLabel = "Share project";
export const headline = "Share Project Alpha";
export const body = "Anyone with a link can view Project Alpha.";
export const confirmation = "Make Project Alpha public";
export const scrollTrigger = "Choose a network";
export const scrollHeadline = "Available networks";
export const scrollChoices = [
  "Studio",
  "Front desk",
  "Meeting room",
  "Reading room",
  "Courtyard",
  "Reception",
  "Guest network",
  "Workshop",
];
export const joinLabel = "Join the selected network";
export const leaveLabel = "Keep my current connection";
export const alertTrigger = "View status";
export const alertHeadline = "Connection lost";
export const alertBody = "Reconnect to continue editing this project.";
export const editorTrigger = "Edit event";
export const editorHeadline = "Edit event";
export const editorFields = ["Title", "Location", "Notes"];
export const resetEditorDraft = (root: ParentNode): void => {
  root.querySelector<HTMLFormElement>("form[data-dialog-draft]")?.reset();
};
export const discardTrigger = "Close editor";
export const discardHeadline = "Discard changes?";
export const discardBody = "Your unsaved event changes will be lost.";
export const discardActions = [
  { label: "Keep editing", value: "keep" },
  { label: "Discard", value: "discard" },
];

export type DialogExample =
  | "share"
  | "scroll"
  | "acknowledge"
  | "scroll-alert"
  | "editor";

export const dialogExample = (value: string | undefined): DialogExample =>
  value === "scroll" ||
  value === "acknowledge" ||
  value === "scroll-alert" ||
  value === "editor"
    ? value
    : "share";

export const parts: readonly DialogAnatomyPart[] = [
  { part: "headline", text: headline },
  { part: "body", text: body },
  {
    part: "actions",
    actions: [
      { label: "Cancel", value: "cancel" },
      { label: "Share", value: "share", "data-agent-confirm": confirmation },
    ],
  },
];

export type FixtureOptions = Pick<
  DialogOptions,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  readonly controlled?: boolean;
  readonly omitBody?: boolean;
  readonly multipleBodies?: boolean;
  readonly omitHeadline?: boolean;
  readonly multipleHeadlines?: boolean;
  readonly directBody?: boolean;
  readonly example?: DialogExample;
};
