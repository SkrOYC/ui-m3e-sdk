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

export { default as Dialog } from "./dialog.svelte";
export { default as DialogHeadline } from "./headline.svelte";
export { default as DialogBody } from "./body.svelte";
export { default as DialogActions } from "./actions.svelte";
export { default as DialogAction } from "./action.svelte";
export type {
  DialogDividerPart,
  DialogHeaderPart,
  DialogPart,
  DialogProps,
} from "./dialog.svelte";
export type { DialogOptions } from "@ui-m3e-sdk/core/descriptions/dialog";
