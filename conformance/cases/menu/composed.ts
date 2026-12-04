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

const choices = [
  { value: "santiago", label: "Santiago" },
  { value: "san-francisco", label: "San Francisco" },
  { value: "san-jose", label: "San Jose" },
  { value: "seattle", label: "Seattle" },
];

export const filterMarkup = `
  <ui-combobox data-ui-m3e="menu">
    <ui-combobox-label>Departure city</ui-combobox-label>
    <ui-combobox-input><input autocomplete="off"></ui-combobox-input>
    <ui-combobox-content data-ui-m3e="menu-content" hidden>
      <ui-combobox-list>
        ${choices.map(({ value, label }) => `<ui-combobox-item value="${value}" data-ui-m3e="menu-item">${label}</ui-combobox-item>`).join("")}
      </ui-combobox-list>
    </ui-combobox-content>
  </ui-combobox>
`;

export const sheetMarkup = `
  <ui-menu data-ui-m3e="menu" presentation="sheet">
    <ui-menu-trigger data-ui-m3e="menu-trigger-wrapper">
      <button data-ui-m3e="menu-trigger">Download options</button>
    </ui-menu-trigger>
    <ui-menu-content data-ui-m3e="menu-content" aria-label="Download options" hidden>
      <ui-menu-item value="quarterly" data-ui-m3e="menu-item">
        <span data-ui-m3e="menu-label">Download the quarterly report with its accompanying spreadsheets</span>
      </ui-menu-item>
      <ui-menu-item value="annual" data-ui-m3e="menu-item">
        <span data-ui-m3e="menu-label">Download the annual report with the full financial appendix</span>
      </ui-menu-item>
    </ui-menu-content>
  </ui-menu>
`;
