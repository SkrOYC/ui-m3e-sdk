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

import { componentPartAttributes } from "../adapter.js";
import { dialogDescription } from "./description.js";
import type { DialogOptions } from "./options.js";

export const dialogRootAttributes = (
  form?: DialogOptions["form"]
): ReturnType<typeof componentPartAttributes> =>
  componentPartAttributes(dialogDescription, "root", { form });

export const dialogRole = (
  form?: DialogOptions["form"]
): "dialog" | "alertdialog" => (form === "alert" ? "alertdialog" : "dialog");

export const dialogParts: Readonly<
  Record<
    | "root"
    | "trigger"
    | "backdrop"
    | "content"
    | "header"
    | "heroIcon"
    | "divider"
    | "scrollBody"
    | "headline"
    | "body"
    | "actions"
    | "action",
    ReturnType<typeof componentPartAttributes>
  >
> = {
  root: dialogRootAttributes(),
  trigger: componentPartAttributes(dialogDescription, "trigger"),
  backdrop: componentPartAttributes(dialogDescription, "backdrop"),
  content: componentPartAttributes(dialogDescription, "content"),
  header: componentPartAttributes(dialogDescription, "header"),
  heroIcon: componentPartAttributes(dialogDescription, "hero-icon"),
  divider: componentPartAttributes(dialogDescription, "divider"),
  scrollBody: componentPartAttributes(dialogDescription, "scroll-body"),
  headline: componentPartAttributes(dialogDescription, "headline"),
  body: componentPartAttributes(dialogDescription, "body"),
  actions: componentPartAttributes(dialogDescription, "actions"),
  action: componentPartAttributes(dialogDescription, "action"),
};
