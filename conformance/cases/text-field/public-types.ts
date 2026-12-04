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

import type {
  TextAreaProps as ReactRootArea,
  TextFieldProps as ReactRootField,
} from "@ui-m3e-sdk/react";
import type {
  TextAreaProps as ReactEntryArea,
  TextFieldProps as ReactEntryField,
} from "@ui-m3e-sdk/react/text-field";
import type {
  TextAreaProps as SvelteRootArea,
  TextFieldProps as SvelteRootField,
} from "@ui-m3e-sdk/svelte";
import type {
  TextAreaProps as SvelteEntryArea,
  TextFieldProps as SvelteEntryField,
} from "@ui-m3e-sdk/svelte/text-field";

interface ExtendedReactRootField extends ReactRootField {
  custom: string;
}
interface ExtendedReactEntryField extends ReactEntryField {
  custom: string;
}
interface ExtendedSvelteRootField extends SvelteRootField {
  custom: string;
}
interface ExtendedSvelteEntryField extends SvelteEntryField {
  custom: string;
}

export const textAreaProps = {
  reactRoot: {
    label: "Notes",
    type: "textarea",
    rows: 3,
  } satisfies ReactRootArea,
  reactEntry: {
    label: "Notes",
    type: "textarea",
    rows: 3,
  } satisfies ReactEntryArea,
  svelteRoot: {
    label: "Notes",
    type: "textarea",
    rows: 3,
  } satisfies SvelteRootArea,
  svelteEntry: {
    label: "Notes",
    type: "textarea",
    rows: 3,
  } satisfies SvelteEntryArea,
};

export type ExtendedFieldProps =
  | ExtendedReactRootField
  | ExtendedReactEntryField
  | ExtendedSvelteRootField
  | ExtendedSvelteEntryField;
