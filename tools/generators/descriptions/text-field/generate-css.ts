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
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const read = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), "utf-8");
const output = new URL(
  "../../../../packages/core/css/components/text-field.generated.css",
  import.meta.url
);
const pinnedCommit = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";
const pinnedAggregate =
  "bed17f8c03a13a8eb5533b3a740aeafebed23904eda34721e482ff5c042da381";
const index: unknown = JSON.parse(
  read("../../../../reference/values/generated/index.json")
);
if (
  typeof index !== "object" ||
  index === null ||
  !("source" in index) ||
  typeof index.source !== "object" ||
  index.source === null ||
  !("commit" in index.source) ||
  index.source.commit !== pinnedCommit ||
  !("aggregateSha256" in index.source) ||
  index.source.aggregateSha256 !== pinnedAggregate
) {
  throw new Error("Text Field tokens do not match the pinned Compose source.");
}

interface ComposeSource {
  readonly path: string;
  readonly sha256: string;
  readonly declarations: readonly string[];
}
const rawLayout: unknown = JSON.parse(
  read(
    "../../../../packages/core/src/descriptions/text-field/compose-layout.json"
  )
);
if (!Array.isArray(rawLayout)) {
  throw new TypeError("Missing Compose layout extraction.");
}
const layout: ComposeSource[] = rawLayout.map((source: unknown) => {
  if (
    typeof source !== "object" ||
    source === null ||
    !("path" in source) ||
    typeof source.path !== "string" ||
    !("sha256" in source) ||
    typeof source.sha256 !== "string" ||
    !("declarations" in source) ||
    !Array.isArray(source.declarations) ||
    !source.declarations.every(
      (declaration: unknown) => typeof declaration === "string"
    )
  ) {
    throw new TypeError("Invalid Compose layout extraction.");
  }
  return {
    path: source.path,
    sha256: source.sha256,
    declarations: source.declarations,
  };
});
if (process.argv.includes("--verify-compose")) {
  await Promise.all(
    layout.map(async (source) => {
      const url = `https://raw.githubusercontent.com/androidx/androidx/${pinnedCommit}/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/${source.path}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Cannot fetch pinned Compose source: ${url}`);
      }
      const contents = await response.text();
      const digest = createHash("sha256").update(contents).digest("hex");
      if (
        digest !== source.sha256 ||
        source.declarations.some(
          (declaration) => !contents.includes(declaration)
        )
      ) {
        throw new Error(
          `Compose layout extraction differs from ${source.path}.`
        );
      }
    })
  );
}
const composeDeclarations = layout.flatMap((source) => source.declarations);
const dimension = (pattern: RegExp, expectedCount = 1): string => {
  const matches = composeDeclarations.flatMap((declaration) => [
    ...declaration.matchAll(pattern),
  ]);
  if (
    matches.length !== expectedCount ||
    matches.some((match) => match.groups?.value !== matches[0]?.groups?.value)
  ) {
    throw new Error(
      `Missing or inconsistent Compose dimension: ${String(pattern)}`
    );
  }
  return `${matches[0]?.groups?.value}px`;
};
const minWidth = dimension(/public val MinWidth: Dp = (?<value>\d+)\.dp/gu, 2);
const padding = dimension(
  /internal val TextFieldPadding\s+get\(\) = (?<value>\d+)\.dp/gu
);
const supportingGap = dimension(
  /internal val SupportingTopPadding\s+get\(\) = (?<value>\d+)\.dp/gu
);
const labelGap = dimension(
  /private val OutlinedTextFieldInnerPadding\s+get\(\) = (?<value>\d+)\.dp/gu
);
const verticalPadding = dimension(
  /internal val TextFieldWithLabelVerticalPadding\s+get\(\) = (?<value>\d+)\.dp/gu
);

const data: unknown = JSON.parse(
  read("../../../../reference/values/generated/comp-tokens.json")
);
if (
  typeof data !== "object" ||
  data === null ||
  !("tokens" in data) ||
  !Array.isArray(data.tokens)
) {
  throw new Error("Missing saved component tokens");
}

const properties = new Map<string, string>();
const tokens: readonly unknown[] = data.tokens;
for (const token of tokens) {
  if (
    typeof token === "object" &&
    token !== null &&
    "customProperty" in token &&
    typeof token.customProperty === "string" &&
    "value" in token &&
    typeof token.value === "object" &&
    token.value !== null &&
    "numericValue" in token.value &&
    typeof token.value.numericValue === "number"
  ) {
    const unit = "unit" in token.value && token.value.unit === "dp" ? "px" : "";
    properties.set(token.customProperty, `${token.value.numericValue}${unit}`);
  }
}

const getToken = (name: string): string => {
  const value = properties.get(name);
  if (value === undefined) {
    throw new Error(`Missing numeric component token ${name}`);
  }
  return value;
};

const values = {
  filled: {
    "stroke-width": "active-indicator-height",
    "focus-stroke-width": "focus-active-indicator-height",
    "disabled-content-opacity": "disabled-input-opacity",
    "disabled-fill-opacity": "disabled-container-opacity",
    "disabled-stroke-opacity": "disabled-active-indicator-opacity",
  },
  outlined: {
    "stroke-width": "outline-width",
    "focus-stroke-width": "focus-outline-width",
    "disabled-content-opacity": "disabled-input-opacity",
    "disabled-stroke-opacity": "disabled-outline-opacity",
  },
};
const variants = Object.entries(values).map(([variant, mapping]) => {
  const tokenPrefix = `--md-${variant}-text-field-`;
  const declarations = Object.entries(mapping).map(([property, token]) => {
    const name = tokenPrefix + token;
    return `  --ui-m3e-text-field-default-${property}: var(${name}, ${getToken(name)});`;
  });
  return `[data-ui-m3e="text-field"]:where([data-variant="${variant}"]) {\n${declarations.join("\n")}\n}`;
});
const defaultHeight = getToken("--md-outlined-text-field-container-height");
const [header] = read(
  "../../../../tools/generators/descriptions/text-field/generate-css.ts"
).split("\n\n");

const css = `${header}

/* Generated by descriptions/text-field/generate-css.ts. */
[data-ui-m3e="text-field"] {
  --ui-m3e-text-field-default-height: ${defaultHeight};
  --ui-m3e-text-field-default-filled-icon-size: ${getToken("--md-filled-text-field-leading-icon-size")};
  --ui-m3e-text-field-default-outlined-icon-size: ${getToken("--md-outlined-text-field-leading-icon-size")};
  /* TextFieldDefaults.MinWidth and TextFieldImpl padding at the pinned Compose revision. */
  --ui-m3e-text-field-default-width: ${minWidth};
  --ui-m3e-text-field-padding: ${padding};
  --ui-m3e-text-field-supporting-gap: ${supportingGap};
  --ui-m3e-text-field-label-gap: ${labelGap};
  --ui-m3e-text-field-multiline-padding: ${verticalPadding};
}

${variants.join("\n\n")}
`;

if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf-8") !== css) {
    throw new Error("Text Field CSS differs from the generated tokens");
  }
} else {
  writeFileSync(output, css);
}
