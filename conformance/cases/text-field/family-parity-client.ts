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

import { captureParity } from "@ui-m3e-sdk/testing";
import type { ParitySnapshot } from "@ui-m3e-sdk/testing";

export {
  checkParity as compareParity,
  checkServerEquivalence as serverEquivalence,
} from "@ui-m3e-sdk/testing";

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const labelHostAttributes = new Set([
  "data-required",
  "data-slot",
  "data-ui-m3e",
  "data-ui-m3e-wrapper",
  "for",
  "id",
]);

const sdkGeneratedId =
  /^ui-sdk-(?:s\d+|_R_[a-z\d]+_)-(?:label|description|error)$/u;
const textFieldIdSuffixes = [
  ["label", "label"],
  ["supporting-text", "description"],
  ["error-text", "error"],
] as const;

const idReferences = [
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-errormessage",
  "aria-labelledby",
  "aria-owns",
];
const idSelector = idReferences.map((name) => `[${name}]`).join(", ");
const whitespace = /\s+/u;

const inactiveWebErrors = (markup: Element): ReadonlySet<string> => {
  const referencedIds = new Set(
    [...markup.querySelectorAll(idSelector)].flatMap((element) =>
      idReferences.flatMap((attribute) =>
        (element.getAttribute(attribute) ?? "").trim().split(whitespace)
      )
    )
  );

  return new Set(
    [
      ...markup.querySelectorAll(
        `ui-field-error${marker("text-field-error-text")}[data-slot="field-error"][hidden]`
      ),
    ]
      .filter(
        (error) =>
          error.id !== "" &&
          markup.querySelectorAll(`#${CSS.escape(error.id)}`).length === 1 &&
          !referencedIds.has(error.id) &&
          getComputedStyle(error).display === "none" &&
          error.getClientRects().length === 0
      )
      .map((error) => error.id)
  );
};

const unwrapTextFieldLabel = (field: Element): void => {
  const host = field.querySelector<HTMLElement>(
    `ui-field-label${marker("text-field-foundation-label")}[data-ui-m3e-wrapper][data-slot="field-label"]`
  );
  const label = host?.firstElementChild;
  if (
    host === null ||
    !(label instanceof HTMLLabelElement) ||
    !label.matches(marker("text-field-label")) ||
    host.childElementCount !== 1 ||
    host.id !== `${label.id}-wrapper` ||
    host.getAttribute("for") !== label.getAttribute("for") ||
    !host.getAttributeNames().every((name) => labelHostAttributes.has(name))
  ) {
    return;
  }

  // Web's Foundation label host owns the required-state marker for its native label.
  if (
    host.dataset.required === "" &&
    !Object.hasOwn(label.dataset, "required")
  ) {
    label.dataset.required = "";
  }
  host.replaceWith(...host.childNodes);
};

export const captureParts = (
  framework: string,
  markup: Element,
  tree: string
): ParitySnapshot => {
  if (markup.querySelector(marker("text-field")) === null) {
    return captureParity(framework, markup, tree);
  }

  const projected = markup.cloneNode(true);
  if (!(projected instanceof Element)) {
    throw new TypeError("Expected a Text Field projection root.");
  }

  const hiddenErrors = inactiveWebErrors(markup);
  for (const error of projected.querySelectorAll(
    marker("text-field-error-text")
  )) {
    // Web needs a mounted Foundation error host while the native equivalent is absent.
    if (hiddenErrors.has(error.id)) {
      error.remove();
    }
  }

  const generatedIds = new Set<string>();
  for (const field of projected.querySelectorAll(marker("text-field"))) {
    unwrapTextFieldLabel(field);
    const input = field.querySelector(`input${marker("text-field-input")}`);
    if (input === null) {
      continue;
    }

    // The Web field host configures the same name preserved on the native input.
    if (
      field.localName === "ui-field" &&
      field.getAttribute("name") === input.getAttribute("name")
    ) {
      field.removeAttribute("name");
    }

    for (const [name, suffix] of textFieldIdSuffixes) {
      const part = field.querySelector(marker(`text-field-${name}`));
      if (
        part !== null &&
        (sdkGeneratedId.test(part.id) ||
          part.id === `${input.id}-field-${suffix}`)
      ) {
        generatedIds.add(part.id);
      }
    }
  }

  const snapshot = captureParity(framework, projected, tree, {
    isGeneratedId: (id) => generatedIds.has(id),
  });
  return {
    ...snapshot,
    parts: snapshot.parts.map((part) => {
      const partMarker = part.attributes.find(
        ([name]) => name === "data-ui-m3e"
      )?.[1];
      if (part.tag === "ui-field" && partMarker === "text-field") {
        return { ...part, tag: "div" };
      }
      if (
        part.tag === "ui-field-description" &&
        partMarker === "text-field-supporting-text" &&
        part.attributes.some(
          ([name, value]) => name === "role" && value === "paragraph"
        )
      ) {
        // A native paragraph and an explicit paragraph have the same accessibility role.
        return {
          ...part,
          attributes: part.attributes.filter(([name]) => name !== "role"),
          tag: "p",
        };
      }
      return part;
    }),
  };
};
