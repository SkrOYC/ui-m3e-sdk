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

import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

import { widthRanges } from "../../../../packages/core/dist/settings/index.js";

const repository = new URL("../../../../", import.meta.url);
const componentCss = new URL("packages/core/css/components/", repository);
const stylesheet = readFileSync(
  new URL("navigation.css", componentCss),
  "utf-8"
);
const responsive = readFileSync(
  new URL(
    "../../../../packages/core/src/descriptions/navigation/responsive.css",
    import.meta.url
  ),
  "utf-8"
);
const output = new URL("navigation.generated.css", componentCss);
const corpus: unknown = JSON.parse(
  readFileSync(
    new URL("reference/values/generated/comp-tokens.json", repository),
    "utf-8"
  )
);

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

if (!record(corpus) || !Array.isArray(corpus.tokens)) {
  throw new TypeError("Expected the pinned component token corpus.");
}

const fallbackPattern =
  /--md-(?<token>navigation-(?:bar|rail)-[a-z0-9-]+),\s+var\(--ui-m3e-\k<token>\)/gu;
const remaining = new Set([
  ...Array.from(
    responsive.matchAll(fallbackPattern),
    (match) => `--ui-m3e-${match.groups?.token ?? ""}`
  ),
  "--ui-m3e-badge-large-size",
  "--ui-m3e-badge-size",
  "--ui-m3e-scrim-container-opacity",
]);
const declarations: string[] = ["  --ui-m3e-navigation-rail-item-inset: 20px;"];
const tokens: readonly unknown[] = corpus.tokens;
for (const token of tokens) {
  if (!record(token) || typeof token.customProperty !== "string") {
    continue;
  }
  const name = token.customProperty.replace("--md-", "--ui-m3e-");
  if (!remaining.has(name)) {
    continue;
  }
  const { value } = token;
  if (
    !record(value) ||
    (name === "--ui-m3e-scrim-container-opacity"
      ? value.kind !== "number"
      : value.kind !== "dimension" || value.unit !== "dp") ||
    typeof value.numericValue !== "number" ||
    !Number.isFinite(value.numericValue)
  ) {
    throw new TypeError(`Expected a finite dp dimension for ${name}.`);
  }
  const unit = value.kind === "dimension" ? "px" : "";
  declarations.push(`  ${name}: ${value.numericValue}${unit};`);
  remaining.delete(name);
}

if (remaining.size > 0) {
  throw new TypeError(
    `Missing navigation dimensions: ${[...remaining].join(", ")}`
  );
}

const noticeEnd = stylesheet.indexOf("@import");
if (
  !stylesheet.startsWith("/**") ||
  noticeEnd === -1 ||
  declarations.length === 0
) {
  throw new TypeError(
    "Expected the Navigation stylesheet and its Apache notice."
  );
}
const notice = stylesheet.slice(0, noticeEnd);
const select = (conditions = ""): string =>
  `[data-ui-m3e="navigation"]${conditions && `:where(${conditions})`}`;

const fixed =
  '[data-ui-m3e-layout="rail"], [data-ui-m3e-layout="expanded-rail"]';
const adaptive = `:not(${fixed})`;
const adaptiveRail = `${adaptive}:not([data-ui-m3e-medium-form="horizontal-bar"])`;
const adaptiveBar = `${adaptive}[data-ui-m3e-medium-form="horizontal-bar"]`;
const expanded = '[data-ui-m3e-layout="expanded-rail"]';

const rangeRule = (
  rangeName: "medium" | "expanded",
  selectors: string,
  body: string
): string => {
  const range = widthRanges.find(({ name }) => name === rangeName);
  if (range === undefined) {
    throw new TypeError(`Missing width range: ${rangeName}.`);
  }
  const rule = `${select(selectors)} {\n${body}\n}`;
  return `@media (min-width: ${range.minWidth}px) {\n${rule.replaceAll(/^(?=.)/gmu, "  ")}\n}\n`;
};

const formRule = /@navigation (?<form>[a-z-]+) \{\n(?<body>[\s\S]*?)\n\}/gu;
const bodies = new Map(
  Array.from(responsive.matchAll(formRule), ({ groups }) => [
    groups?.form,
    groups?.body,
  ])
);
const form = (name: string): string => {
  const body = bodies.get(name);
  if (body === undefined) {
    throw new TypeError(`Missing Navigation form: ${name}.`);
  }
  return body;
};
const block = (selectors: string, body: string): string =>
  `${select(selectors)} {\n${body}\n}\n`;

const primaryItem =
  '[data-ui-m3e="navigation-item"]:not([data-ui-m3e-secondary]), [data-ui-m3e="navigation-item-wrapper"]:not([secondary]:not([secondary="false"]))';
const horizontalPadding = [20, 15, 10, 5, 0].map((percentage, index) => {
  const count = index + 3;
  return rangeRule(
    "medium",
    `${adaptiveBar}:has(> :nth-child(${count} of ${primaryItem}))`,
    `  --ui-m3e-navigation-horizontal-bar-padding: ${percentage}%;`
  );
});
const rules = [
  block("", form("bar")),
  rangeRule("medium", adaptiveBar, form("horizontal-bar")),
  ...horizontalPadding,
  block(fixed, form("rail")),
  rangeRule("medium", adaptiveRail, form("rail")),
  // A horizontal bar at medium widths needs the rail defaults first at expanded widths.
  rangeRule("expanded", adaptiveBar, form("rail")),
  block(expanded, form("expanded-rail")),
  rangeRule("expanded", adaptive, form("expanded-rail")),
].join("\n");
const generated = `${notice}/* Generated from component tokens, Navigation rules, and widthRanges. */\n\n[data-ui-m3e="navigation"],\n[data-ui-m3e="navigation-modal"] {\n${declarations.join("\n")}\n}\n\n${rules}`;

if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf-8") !== generated) {
    throw new Error(
      "Navigation CSS differs from the pinned Material Reference."
    );
  }
} else {
  writeFileSync(output, generated);
}
