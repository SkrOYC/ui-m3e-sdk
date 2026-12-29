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

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";

import { widthRangeMediaFeature } from "../../../../packages/core/dist/settings/index.js";
import { polygonCss } from "../../../../packages/core/src/blocks/shapes/polygon.ts";

const revision = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";
const source = `https://raw.githubusercontent.com/androidx/androidx/${revision}/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Menu.kt`;
const checksum =
  "f6fe29552c15e79a2a102d65fc450bb60c34816cbda0580e98c8539588ce2938";
const root = new URL("../../../../", import.meta.url);
const styles = new URL("packages/core/css/components/", root);
const output = new URL("menu.generated.css", styles);
const stylesheet = await readFile(new URL("menu.css", styles), "utf-8");
const foundation: unknown = JSON.parse(
  await readFile(
    new URL("packages/core/node_modules/@ui-sdk/core/package.json", root),
    "utf-8"
  )
);
if (
  typeof foundation !== "object" ||
  foundation === null ||
  !("version" in foundation) ||
  foundation.version !== "0.1.0-beta.17"
) {
  throw new Error(
    "Recheck the Foundation Menu placement gap for this version."
  );
}
const response = await fetch(source);
if (!response.ok) {
  throw new Error(`Unable to read ${source} (${response.status}).`);
}
const kotlin = await response.text();
if (createHash("sha256").update(kotlin).digest("hex") !== checksum) {
  throw new Error("The pinned Menu.kt checksum differs.");
}

const dimensions = [
  [
    "min-width",
    /DropdownMenuItemDefaultMinWidth\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  [
    "max-width",
    /DropdownMenuItemDefaultMaxWidth\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  [
    "block-padding",
    /DropdownMenuVerticalPadding\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  [
    "inline-padding",
    /DropdownMenuItemHorizontalPadding\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  [
    "row-height",
    /MenuListItemContainerHeight\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  [
    "icon-gap",
    /private val DropdownMenuIconTextPadding\s+=[^\n]*\n\s+if \([^)]+\) \d+\.dp else (?<dimension>\d+)\.dp/u,
  ],
  [
    "group-label-height",
    /DropdownMenuGroupDefaultMinHeight\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
  ["vertical-margin", /MenuVerticalMargin\s+get\(\) = (?<dimension>\d+)\.dp/u],
  [
    "viewport-margin",
    /MenuHorizontalMargin\s+get\(\) = (?<dimension>\d+)\.dp/u,
  ],
] as const;

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const corpus: unknown = JSON.parse(
  await readFile(
    new URL("reference/values/generated/comp-tokens.json", root),
    "utf-8"
  )
);
if (!record(corpus) || !Array.isArray(corpus.tokens)) {
  throw new TypeError("Expected the pinned component token corpus.");
}
const tokens: readonly unknown[] = corpus.tokens;
const numericTokens = [
  ["group-padding", "--md-segmented-menu-group-padding", "px"],
  ["icon-size", "--md-segmented-menu-item-leading-icon-size", "px"],
  ["item-height", "--md-segmented-menu-item", "px"],
  ["item-padding", "--md-segmented-menu-item-top-space", "px"],
  ["active-corner", "--md-segmented-menu-active-container-shape", "px"],
  ["badge-height", "--md-badge-large-size", "px"],
  ["divider-thickness", "--md-divider-thickness", "px"],
  ["disabled-opacity", "--md-list-item-disabled-label-text-opacity", ""],
] as const;

const declarations = dimensions.map(([name, pattern]) => {
  const dimension = pattern.exec(kotlin)?.groups?.dimension;
  if (dimension === undefined) {
    throw new TypeError(`Missing pinned Menu.kt dimension ${name}.`);
  }
  return `  --ui-m3e-menu-${name}: ${dimension}px;`;
});
const closedScale = /const val ClosedScaleTarget = (?<scale>[\d.]+)f/u.exec(
  kotlin
)?.groups?.scale;
if (closedScale === undefined) {
  throw new TypeError("Missing pinned Menu.kt closed scale.");
}
// Foundation beta.17's default Menu gap is measured at 4 CSS px.
declarations.push(
  `  --ui-m3e-menu-closed-scale: ${closedScale};`,
  "  --ui-m3e-menu-foundation-gap: 4px;"
);
for (const [name, key, unit] of numericTokens) {
  const token = tokens.find(
    (entry) => record(entry) && entry.customProperty === key
  );
  if (
    !record(token) ||
    !record(token.value) ||
    typeof token.value.numericValue !== "number" ||
    !Number.isFinite(token.value.numericValue)
  ) {
    throw new TypeError(`Missing numeric component token ${key}.`);
  }
  declarations.push(
    `  --ui-m3e-menu-${name}: ${token.value.numericValue}${unit};`
  );
}

// Material Symbols Outlined 0.51.0 by Google (Apache-2.0), check and arrow_right.
const iconPolygon = (points: readonly [number, number][]): string =>
  polygonCss(points.map(([x, y]) => ({ x: x / 960, y: (y - 96) / 960 })));
const check = iconPolygon([
  [806, 392],
  [382, 816],
  [154, 588],
  [211, 531],
  [382, 702],
  [749, 335],
]);
const arrow = iconPolygon([
  [600, 576],
  [400, 776],
  [400, 376],
]);
declarations.push(
  `  --ui-m3e-menu-check: ${check};`,
  `  --ui-m3e-menu-arrow: ${arrow};`
);

const notice = stylesheet.slice(0, stylesheet.indexOf("@import"));
const compactHeight = 320;
const fallback = `@supports not ((inset-block-start: anchor(self-end)) and (anchor-scope: all)) {
  [data-ui-m3e="menu-content"]:where([data-open]:not([data-side], [data-presentation="sheet"])) {
    --ui-m3e-menu-unpositioned-block-limit: calc(
      100dvb - 2 * var(--ui-m3e-menu-vertical-margin) + 2 * var(--ui-m3e-menu-content-padding)
    );

    position: absolute;
    inset-block-start: 100%;
    inset-inline-start: 0;
  }

  @media ${widthRangeMediaFeature("compact")} and (max-height: ${compactHeight}px) {
    [data-ui-m3e="menu-content"]:where([data-open]:not([data-side], [data-presentation="sheet"])) {
      --ui-m3e-menu-block-reserve: min(
        25dvb,
        var(--md-sys-touch-target-minimum) + 2 *
          var(--ui-m3e-menu-viewport-margin)
      );
      --ui-m3e-menu-unpositioned-block-limit: calc(
        100dvb - 2 * var(--ui-m3e-menu-block-reserve)
      );
      --ui-m3e-menu-unpositioned-gap: 0;

      position: fixed;
      inset-block: auto var(--ui-m3e-menu-block-reserve);
      inset-inline: auto var(--ui-m3e-menu-viewport-margin);
    }
  }
}
`;
const generated = `${notice}/* Generated from pinned Compose Menu.kt, comp-tokens.json, Material Symbols Outlined 0.51.0, and Foundation beta.17. */\n\n[data-ui-m3e="menu-content"] {\n${declarations.join("\n")}\n}\n\n${fallback}`;

if (process.argv.includes("--check")) {
  if ((await readFile(output, "utf-8")) !== generated) {
    throw new Error("Menu CSS differs from the pinned Material Reference.");
  }
} else {
  await writeFile(output, generated);
}
