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

import { widthRanges } from "../../../../packages/core/dist/settings/index.js";

const revision = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";
const source = `https://raw.githubusercontent.com/androidx/androidx/${revision}/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/AlertDialog.kt`;
const checksum =
  "4b5d670bc94af8f80ea9886d571437d5226ff99661ee251b8135274a6e78ff13";
const root = new URL("../../../../", import.meta.url);
const styles = new URL("packages/core/css/components/", root);
const output = new URL("dialog.generated.css", styles);
const stylesheet = await readFile(new URL("dialog.css", styles), "utf-8");
const response = await fetch(source);
if (!response.ok) {
  throw new Error(`Unable to read ${source} (${response.status}).`);
}
const kotlin = await response.text();
if (createHash("sha256").update(kotlin).digest("hex") !== checksum) {
  throw new Error("The pinned AlertDialog.kt checksum differs.");
}

const dimensions = [
  ["min-width", /DialogMinWidth\s+get\(\) = (?<dimension>\d+)\.dp/u],
  ["max-width", /DialogMaxWidth\s+get\(\) = (?<dimension>\d+)\.dp/u],
  [
    "padding",
    /private val dialogPaddingValue\s+get\(\) = if \([^)]+\) \d+\.dp else (?<dimension>\d+)\.dp/u,
  ],
  [
    "headline-gap",
    /TitlePadding = PaddingValues\(bottom = (?<dimension>\d+)\.dp\)/u,
  ],
  [
    "body-gap",
    /private val textPaddingValue\s+get\(\) = if \([^)]+\) \d+\.dp else (?<dimension>\d+)\.dp/u,
  ],
  ["action-gap", /ButtonsMainAxisSpacing\s+get\(\) = (?<dimension>\d+)\.dp/u],
  [
    "icon-gap",
    /IconPadding = PaddingValues\(bottom = (?<dimension>\d+)\.dp\)/u,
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
  ["scrim-opacity", "--md-scrim-container-opacity", ""],
  ["icon-size", "--md-dialog-icon-size", "px"],
  ["divider-size", "--md-divider-thickness", "px"],
  ["header-size", "--md-dialog-full-screen-header-height", "px"],
  ["footer-size", "--md-dialog-full-screen-action-bar-height", "px"],
  ["wide-edge", "--md-dialog-expanded-custom-placement-margin", "px"],
] as const;

const declarations = dimensions.map(([name, pattern]) => {
  const dimension = pattern.exec(kotlin)?.groups?.dimension;
  if (dimension === undefined) {
    throw new TypeError(`Missing pinned AlertDialog.kt dimension ${name}.`);
  }
  return `  --ui-m3e-dialog-${name}: ${dimension}px;`;
});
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
    `  --ui-m3e-dialog-${name}: ${token.value.numericValue}${unit};`
  );
}

const notice = stylesheet.slice(0, stylesheet.indexOf("@import"));
const compact = {
  "inset-inline": "0",
  "inset-block": "var(--visual-viewport-top, 0) auto",
  margin: "0",
  "padding-start": "0",
  "block-size": "var(--visual-viewport-height, 100dvb)",
  "inline-size": "100dvi",
  radius: "0",
  shadow: "none",
  scrim: "0",
  "header-margin": "calc(-1 * var(--ui-m3e-dialog-edge))",
  "header-padding": "var(--ui-m3e-dialog-action-gap)",
  "footer-size": "var(--ui-m3e-dialog-footer-size)",
  "start-color": "var(--md-sys-color-primary)",
  "start-clip":
    "inset(var(--ui-m3e-dialog-full-screen-origin, 100% 0 0 0) round var(--ui-m3e-dialog-radius))",
};
const compactDeclarations = (reset: boolean): string =>
  Object.entries(compact)
    .map(
      ([name, value]) =>
        `  --ui-m3e-dialog-compact-${name}: ${reset ? "initial" : value};`
    )
    .join("\n");
const generated = `${notice}/* Generated from pinned Compose AlertDialog.kt, comp-tokens.json, and widthRanges. */

[data-ui-m3e="dialog"] {
${compactDeclarations(true)}
}

[data-ui-m3e="dialog-content"],
[data-ui-m3e="dialog-backdrop"] {
${declarations.join("\n")}
}

@media (width < ${widthRanges[1].minWidth}px) {
  [data-ui-m3e="dialog"]:where([data-form="adaptive"]) > [data-ui-m3e="dialog-content"],
  [data-ui-m3e="dialog"]:where([data-form="adaptive"]) > [data-ui-m3e="dialog-backdrop"] {
${compactDeclarations(false).replaceAll(/^/gmu, "  ")}
  }
}
`;

if (process.argv.includes("--check")) {
  if ((await readFile(output, "utf-8")) !== generated) {
    throw new Error("Dialog CSS differs from the pinned Material Reference.");
  }
} else {
  await writeFile(output, generated);
}
