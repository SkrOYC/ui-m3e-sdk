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

import type { SwitchOptions } from "../../../packages/core/src/descriptions/switch/description.js";

interface Specimen extends SwitchOptions {
  readonly defaultChecked?: boolean;
  readonly disabled?: boolean;
  readonly id: string;
  readonly label: string;
  readonly value?: string;
}

export const specimens: readonly Specimen[] = [
  { id: "notifications", label: "Notifications", value: "enabled" },
  {
    defaultChecked: true,
    icons: "selected",
    id: "location",
    label: "Location",
  },
  { icons: "unselected", id: "bluetooth", label: "Bluetooth" },
  { defaultChecked: true, icons: "both", id: "wifi", label: "Wi-Fi" },
  {
    defaultChecked: true,
    disabled: true,
    icons: "both",
    id: "backups",
    label: "Backups",
  },
];

export const backupSetting = {
  id: "mobile-backup",
  label: "Back up on mobile data",
  support: "May use your data plan.",
} as const;
export const alertsSetting = {
  id: "security-alerts",
  label: "Security alerts",
  support: "Managed by your organization.",
} as const;

export const densities = ["0", "-1", "-2", "-3"] as const;
export const formId = "switch-form";
