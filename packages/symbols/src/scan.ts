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

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { getCodePoint } from "./codepoints.js";

export interface SymbolScanOptions {
  readonly root?: string;
  readonly sources?: readonly string[];
  readonly manual?: readonly string[];
}

const sourceExtensions = new Set([
  ".astro",
  ".html",
  ".htm",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".svelte",
  ".ts",
  ".tsx",
  ".vue",
]);
const generatedDirectories = new Set([
  "build",
  "coverage",
  "dist",
  "node_modules",
]);
const excludedFile = /(?:\.d|\.test|\.spec)\.[^.]+$/u;
const markupTag =
  /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|<(?<tag>[A-Za-z][\w.:-]*)(?=[\s/>])/gu;
const attribute = /\s+(?<attribute>[\w.:-]+)(?:\s*(?<equals>=)\s*)?/uy;
const quotedValue =
  /"(?<double>(?:\\.|[^"\\])*)"|'(?<single>(?:\\.|[^'\\])*)'|`(?<template>(?:\\.|[^`\\])*)`/suy;
const unquotedValue = /[^\s<>/]+/uy;

const readQuotedValue = (
  source: string,
  offset: number
): RegExpExecArray | null => {
  quotedValue.lastIndex = offset;
  return quotedValue.exec(source);
};

const readExpression = (source: string, offset: number): number => {
  let depth = 1;

  for (let cursor = offset + 1; cursor < source.length; cursor += 1) {
    const value = readQuotedValue(source, cursor);
    if (value) {
      cursor += value[0].length - 1;
    } else if (source[cursor] === "{") {
      depth += 1;
    } else if (source[cursor] === "}") {
      depth -= 1;
      if (depth === 0) {
        return cursor + 1;
      }
    }
  }

  return source.length;
};

const readAttributeValue = (
  source: string,
  offset: number
): { readonly end: number; readonly name?: string } => {
  if (source[offset] === "{") {
    const end = readExpression(source, offset);
    const expression = source.slice(offset + 1, end - 1).trim();
    const quoted = readQuotedValue(expression, 0);
    return {
      end,
      name:
        quoted?.[0] === expression
          ? (quoted[1] ?? quoted[2] ?? quoted[3])
          : undefined,
    };
  }

  const quoted = readQuotedValue(source, offset);
  if (quoted) {
    return { end: offset + quoted[0].length, name: quoted[1] ?? quoted[2] };
  }

  unquotedValue.lastIndex = offset;
  const unquoted = unquotedValue.exec(source);
  return { end: offset + (unquoted?.[0].length ?? 1), name: unquoted?.[0] };
};

const scanMarkup = (source: string, names: Set<string>): void => {
  for (const tag of source.matchAll(markupTag)) {
    if (tag.groups?.tag === undefined) {
      continue;
    }

    let cursor = tag.index + tag[0].length;
    while (cursor < source.length) {
      const character = source[cursor];
      if (character === ">" || character === "<") {
        break;
      }

      attribute.lastIndex = cursor;
      const match = attribute.exec(source);
      if (match) {
        cursor += match[0].length;
        if (match.groups?.equals !== undefined) {
          const { end, name } = readAttributeValue(source, cursor);
          if (
            (match.groups.attribute === "icon" ||
              match.groups.attribute === "data-ui-m3e-symbol") &&
            name !== undefined &&
            getCodePoint(name) !== undefined
          ) {
            names.add(name);
          }
          cursor = end;
        }
      } else {
        cursor =
          character === "{" ? readExpression(source, cursor) : cursor + 1;
      }
    }
  }
};

export const scanSymbolText = (source: string): readonly string[] => {
  const names = new Set<string>();
  scanMarkup(source, names);
  return [...names];
};

const scanPath = async (
  source: string,
  names: Set<string>,
  isDirectory: boolean
): Promise<void> => {
  if (!isDirectory) {
    if (
      sourceExtensions.has(path.extname(source)) &&
      !excludedFile.test(source)
    ) {
      scanMarkup(await readFile(source, "utf-8"), names);
    }
    return;
  }

  const entries = await readdir(source, { withFileTypes: true });
  await Promise.all(
    entries
      .filter(
        (entry) =>
          !entry.name.startsWith(".") &&
          !generatedDirectories.has(entry.name) &&
          (entry.isFile() || entry.isDirectory())
      )
      .map(async (entry) => {
        await scanPath(
          path.resolve(source, entry.name),
          names,
          entry.isDirectory()
        );
      })
  );
};

export const scanSymbolNames = async ({
  root = process.cwd(),
  sources = ["."],
  manual = [],
}: SymbolScanOptions = {}): Promise<readonly string[]> => {
  const names = new Set<string>();
  for (const name of manual) {
    if (getCodePoint(name) === undefined) {
      throw new Error(`Unknown Material Symbol "${name}" in the manual list.`);
    }
    names.add(name);
  }

  await Promise.all(
    [...new Set(sources)].map(async (source) => {
      const fullPath = path.resolve(root, source);
      const entry = await stat(fullPath);
      if (!entry.isDirectory() && !entry.isFile()) {
        throw new Error(
          `Symbol source is neither a file nor a directory: ${source}.`
        );
      }
      await scanPath(fullPath, names, entry.isDirectory());
    })
  );

  return [...names].toSorted();
};
