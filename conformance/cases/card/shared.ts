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

import type { ActionDetails } from "@ui-sdk/core";

import type { CardOptions } from "../../../packages/core/src/descriptions/card/description.js";
import { cardDescription } from "../../../packages/core/src/descriptions/card/description.js";

export const variants: readonly NonNullable<CardOptions["variant"]>[] =
  cardDescription.options[0].values;
export const label = "Open details";
export const approvalReason = "Open the details card";
export const schemes = ["light", "dark"] as const;
export const albumLabel = "Read album notes";
export const unavailableAlbumLabel = "Unavailable album notes";
export const albumDestination = "#album-notes";
export const vetoState = { veto: false };
export const setVeto = (value: boolean): void => {
  vetoState.veto = value;
};
export const activate = (
  _event: Event | undefined,
  details: Pick<ActionDetails, "source"> & { readonly cancel?: () => void }
): void => {
  const { source } = details;
  if (vetoState.veto) {
    details.cancel?.();
    return;
  }
  const output = document.querySelector<HTMLOutputElement>("#card-result");
  if (output !== null) {
    const count = Number(output.dataset.count) + 1;
    output.dataset.count = String(count);
    output.textContent = source;
  }
};
