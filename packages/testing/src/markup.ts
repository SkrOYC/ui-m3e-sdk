import { uiM3eAttributePrefix } from "@ui-m3e-sdk/core/diagnostics";

import { gateResult } from "./result.js";
import type { ReleaseGateResult } from "./result.js";

export interface MarkupComparisonOptions {
  readonly isGeneratedId?: (id: string) => boolean;
}

const idReferenceAttributes = new Set([
  "aria-activedescendant",
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-errormessage",
  "aria-flowto",
  "aria-labelledby",
  "aria-owns",
  "for",
  "form",
  "headers",
  "list",
  "popovertarget",
]);

const whitespace = /\s+/u;

const attributeReader = (
  root: ParentNode,
  { isGeneratedId }: MarkupComparisonOptions
): ((element: Element) => readonly [string, string][]) => {
  const ids = new Map<string, string>();
  if (isGeneratedId !== undefined) {
    for (const { id } of root.querySelectorAll("[id]")) {
      if (isGeneratedId(id) && !ids.has(id)) {
        ids.set(id, `generated-id[${ids.size}]`);
      }
    }
  }

  return (element) =>
    [...element.attributes]
      .map(({ name, value }): [string, string] => {
        if (name === "id") {
          return [name, ids.get(value) ?? value];
        }
        if (idReferenceAttributes.has(name)) {
          return [
            name,
            value
              .trim()
              .split(whitespace)
              .map((id) => ids.get(id) ?? id)
              .join(" "),
          ];
        }
        if (
          (name === "href" || name === "xlink:href") &&
          value.startsWith("#")
        ) {
          const normalized = ids.get(value.slice(1));
          return [name, normalized === undefined ? value : `#${normalized}`];
        }
        return [name, value];
      })
      .toSorted(([left], [right]) => left.localeCompare(right));
};

interface MarkupPart {
  readonly tag: string;
  readonly attributes: readonly [string, string][];
}

interface MarkupSnapshot extends MarkupPart {
  readonly children: readonly (MarkupSnapshot | string)[];
}

const snapshotMarkup = (
  root: ParentNode,
  options: MarkupComparisonOptions
): readonly (MarkupSnapshot | string)[] => {
  const attributes = attributeReader(root, options);
  const children = (parent: ParentNode): (MarkupSnapshot | string)[] => {
    const snapshot: (MarkupSnapshot | string)[] = [];
    for (const node of parent.childNodes) {
      if (node instanceof Element) {
        snapshot.push({
          attributes: attributes(node),
          children: children(node),
          tag: node.localName,
        });
      } else if (
        node.nodeType === Node.TEXT_NODE &&
        node.textContent !== null
      ) {
        const previous = snapshot.at(-1);
        if (typeof previous === "string") {
          snapshot[snapshot.length - 1] = previous + node.textContent;
        } else {
          snapshot.push(node.textContent);
        }
      }
    }
    return snapshot;
  };

  return children(root);
};

export const checkServerEquivalence = (
  serverMarkup: string,
  activated: Element,
  options: MarkupComparisonOptions = {}
): ReleaseGateResult => {
  const template = activated.ownerDocument.createElement("template");
  template.innerHTML = serverMarkup;
  const before = snapshotMarkup(template.content, options);
  const after = snapshotMarkup(activated, options);
  if (
    template.content.childElementCount === 0 ||
    activated.childElementCount === 0
  ) {
    return gateResult("server-equivalence", [
      "Expected server and activated markup to contain elements.",
    ]);
  }
  return gateResult(
    "server-equivalence",
    JSON.stringify(before) === JSON.stringify(after)
      ? []
      : [
          `Server: ${JSON.stringify(before)}. Activated: ${JSON.stringify(after)}.`,
        ]
  );
};

export interface ParitySnapshot {
  readonly name: string;
  readonly parts: readonly MarkupPart[];
  readonly accessibilityTree: string;
}

export const captureParity = (
  name: string,
  wrapper: Element,
  accessibilityTree: string,
  options: MarkupComparisonOptions = {}
): ParitySnapshot => {
  const attributes = attributeReader(wrapper, options);
  return {
    accessibilityTree: accessibilityTree.trim(),
    name,
    parts: [
      ...wrapper.querySelectorAll(`[data-slot], [${uiM3eAttributePrefix}]`),
    ]
      .filter(
        (part) =>
          part.matches("[data-slot]") ||
          getComputedStyle(part).display !== "contents"
      )
      .map((part) => ({
        attributes: attributes(part),
        tag: part.localName,
      })),
  };
};

export const checkParity = (
  snapshots: readonly ParitySnapshot[]
): ReleaseGateResult => {
  const [baseline, ...candidates] = snapshots;
  if (baseline === undefined || candidates.length === 0) {
    return gateResult("parity", [
      "Provide a baseline and at least one candidate.",
    ]);
  }

  const failures = snapshots.flatMap(({ name, parts, accessibilityTree }) => [
    ...(parts.length === 0 ? [`${name} has no Parts.`] : []),
    ...(accessibilityTree.length === 0
      ? [`${name} has no accessibility tree.`]
      : []),
  ]);
  for (const candidate of candidates) {
    if (JSON.stringify(candidate.parts) !== JSON.stringify(baseline.parts)) {
      failures.push(
        `${candidate.name} differs from ${baseline.name} in its Parts.`
      );
    }
    if (candidate.accessibilityTree !== baseline.accessibilityTree) {
      failures.push(
        `${candidate.name} differs from ${baseline.name} in its accessibility tree.`
      );
    }
  }
  return gateResult("parity", failures);
};
