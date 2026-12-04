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

import { toLocale } from "@ui-sdk/core";

import { resolveRegionLocale } from "../../settings/region.js";
import type { TextFieldOptions } from "./description.js";

export type TextFieldType =
  | "email"
  | "password"
  | "search"
  | "tel"
  | "text"
  | "url";

export interface TextFieldConfiguration extends TextFieldOptions {
  readonly label: string;
  readonly supportingText?: string;
  readonly supportOnFocus?: boolean;
  readonly errorText?: string;
  readonly invalid?: boolean;
  readonly showCharacterCount?: boolean;
  readonly characterCountLabel?: string;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly adjacentLabel?: boolean;
  readonly maxLength?: number;
  readonly locale?: string;
}

export const textFieldDescriptionReferences = (
  references: unknown,
  authored: string | null | undefined,
  supportingText: string | undefined,
  ...partIds: readonly (string | undefined)[]
): string | undefined => {
  const ids: string[] =
    typeof references === "string" ? (references.match(/\S+/gu) ?? []) : [];
  const authoredCount = authored?.match(/\S+/gu)?.length ?? 0;
  if (
    (supportingText === undefined || supportingText === "") &&
    ids[authoredCount]?.endsWith("-description")
  ) {
    ids.splice(authoredCount, 1);
  }
  ids.splice(authoredCount, 0, ...partIds.filter((id) => id !== undefined));
  return [...new Set(ids)].join(" ") || undefined;
};

export const defaultCharacterCountLabel = "Character count";

export const formatTextFieldCount = (
  value: string,
  maxLength?: number,
  locale?: string
): string => {
  const number = new Intl.NumberFormat(toLocale(locale ?? "") ?? "en");
  const count = number.format(value.length);
  return maxLength === undefined
    ? count
    : `${count} / ${number.format(maxLength)}`;
};

export const watchTextFieldLocale = (
  element: Element,
  receive: (locale: string | undefined) => void
): (() => void) => {
  const update = (): void => {
    receive(resolveRegionLocale(element));
  };
  update();

  const observer = new MutationObserver(update);
  for (
    let ancestor: Element | null = element;
    ancestor !== null;
    ancestor = ancestor.parentElement
  ) {
    observer.observe(ancestor, { attributeFilter: ["lang"], attributes: true });
  }
  return () => {
    observer.disconnect();
  };
};
