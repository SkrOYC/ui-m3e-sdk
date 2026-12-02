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

export const fields = [
  {
    defaultValue: "Ada",
    errorText: "Enter your display name.",
    id: "profile-display-name",
    label: "Display name",
    maxLength: 1200,
    name: "display-name",
    required: true,
    showCharacterCount: true,
    supportingText: "Shown on your profile.",
    type: "text",
    variant: "filled",
  },
  {
    defaultValue: "reader@example.test",
    errorText: "Enter a valid email address.",
    id: "profile-email",
    label: "Email address",
    maxLength: 1200,
    name: "email",
    required: true,
    showCharacterCount: true,
    supportingText: "Used for account messages.",
    type: "email",
    variant: "outlined",
  },
] as const;
