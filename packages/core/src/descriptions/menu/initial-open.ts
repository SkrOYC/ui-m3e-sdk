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

export const observeMenuInitialClose = (
  root: HTMLElement,
  onClose: () => void
): (() => void) => {
  const check = () => {
    const content = root.querySelector(
      '[data-ui-m3e="menu-content"]:not([data-nested])'
    );
    if (
      content instanceof HTMLElement &&
      Object.hasOwn(content.dataset, "closed")
    ) {
      observer.disconnect();
      onClose();
    }
  };
  const observer = new MutationObserver(check);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-closed"],
    childList: true,
    subtree: true,
  });
  check();
  return () => {
    observer.disconnect();
  };
};
