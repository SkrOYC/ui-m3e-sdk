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

import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { Font, Glyph, Path } from "opentype.js";
import subsetFont from "subset-font";

import { getCodePoint } from "./codepoints.js";

const sourceFontUrl = fileURLToPath(
  import.meta.resolve("material-symbols/material-symbols-outlined.woff2")
);

export const stylesheetFile = "ui-m3e-symbols.css";
export const fontFile = "ui-m3e-symbols.woff2";

const symbolSelector = "[data-ui-m3e-symbol]";

export const symbolLayout = `[data-ui-m3e-symbol] {
  display: inline-block;
  position: relative;
  flex: none;
  inline-size: 1em;
  block-size: 1em;
  overflow: hidden;
  line-height: 1;
}

[data-ui-m3e-symbol]::before {
  font-variation-settings: "FILL" var(--ui-m3e-symbol-fill, 0), "wght" var(--ui-m3e-symbol-weight, 400);
}
`;

export interface SymbolAssets {
  readonly stylesheet: string;
  readonly font?: Buffer;
}

const em = 1000;
let sourceFont: Promise<Buffer> | undefined;

const loadSourceFont = async (): Promise<Buffer> => {
  sourceFont ??= readFile(sourceFontUrl);
  return await sourceFont;
};

const checksum = (data: DataView, start: number, length: number): number => {
  let sum = 0;
  for (let offset = start; offset < start + length; offset += 4) {
    sum += data.getUint32(offset);
  }
  return sum;
};

const normalizeFontTimestamp = (font: ArrayBuffer): void => {
  const data = new DataView(font);
  const directoryEnd = 12 + data.getUint16(4) * 16;
  for (let record = 12; record < directoryEnd; record += 16) {
    if (data.getUint32(record) !== 0x68_65_61_64) {
      continue;
    }

    const head = data.getUint32(record + 8);
    const length = data.getUint32(record + 12);
    // opentype.js writes the current time to head.modified even when created is fixed.
    data.setBigUint64(head + 28, data.getBigUint64(head + 20));
    data.setUint32(head + 8, 0);
    data.setUint32(record + 4, checksum(data, head, length));
    data.setUint32(
      head + 8,
      0xb1_b0_af_ba - checksum(data, 0, data.byteLength)
    );
    return;
  }
};

const blankFallback = (codePoints: readonly number[]): string => {
  const glyphs = [
    new Glyph({
      name: ".notdef",
      advanceWidth: em,
      path: new Path(),
    }),
    ...codePoints.map(
      (point) =>
        new Glyph({
          name: `uni${point.toString(16)}`,
          unicode: point,
          advanceWidth: em,
          path: new Path(),
        })
    ),
  ];
  const font = new Font({
    familyName: "UI M3E Symbols Blank",
    styleName: "Regular",
    unitsPerEm: em,
    ascender: em,
    descender: 0,
    createdTimestamp: 1,
    glyphs,
  });

  const data = font.toArrayBuffer();
  normalizeFontTimestamp(data);
  return Buffer.from(data).toString("base64");
};

const codePointEscape = (point: number): string => `\\${point.toString(16)}`;

export const createSymbolAssets = async (
  names: readonly string[],
  fontUrl: string,
  family = "UI M3E Symbols"
): Promise<SymbolAssets> => {
  const points = new Map<string, number>();
  for (const name of names) {
    const point = getCodePoint(name);
    if (point !== undefined) {
      points.set(name, point);
    }
  }
  if (points.size === 0) {
    return { stylesheet: symbolLayout };
  }

  const uniquePoints = [...new Set(points.values())];
  const font = await subsetFont(
    await loadSourceFont(),
    String.fromCodePoint(...uniquePoints),
    { targetFormat: "woff2", variationAxes: { GRAD: 0, opsz: 24 } }
  );
  const blank = `${family} Blank`;
  const rules = Array.from(points, ([name, point]) => {
    const selector = `${symbolSelector}:where([data-ui-m3e-symbol="${name}"])`;
    const codePoint = codePointEscape(point);
    return `
${selector}::before {
  content: "${codePoint}" / "";
  font-family: "${family}", "${blank}";
}

${selector}::after {
  content: "${codePoint}" / "";
  font-family: "${blank}";
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}
`;
  });
  const styles = `/* Material Symbols Outlined by Google, subset for this application. Apache-2.0. */
@font-face {
  font-family: "${family}";
  src: url("${fontUrl}") format("woff2");
  font-display: block;
  font-weight: 100 700;
}

@font-face {
  font-family: "${blank}";
  src: url("data:font/otf;base64,${blankFallback(uniquePoints)}") format("opentype");
  font-display: block;
}
${rules.join("")}
`;
  return { stylesheet: styles, font };
};
