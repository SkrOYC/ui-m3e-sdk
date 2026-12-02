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

import "@ui-m3e-sdk/core/css/base.css";
import "@ui-m3e-sdk/core/css/components/icon-button.css";
import { IconButton } from "@ui-m3e-sdk/react/icon-button";
import { createRoot } from "react-dom/client";

const controls = document.querySelector("#controls");
if (controls === null) {
  throw new Error("The symbols fixture is missing its controls container.");
}

createRoot(controls).render(
  <div data-ui-m3e-region>
    <IconButton
      aria-label="Save favorite"
      icon={<span aria-hidden="true" data-ui-m3e-symbol="favorite" />}
      size="small"
    />
    <IconButton
      aria-label="Open project"
      icon={
        <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 3h18v4H7v14H3z" />
        </svg>
      }
      size="small"
    />
  </div>
);
