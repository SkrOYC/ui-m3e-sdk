import { uiM3eMarkerFamilySuffixes } from "./styles-contract.ts";

export interface CssDiagnostic {
  readonly column: number;
  readonly line: number;
  readonly message: string;
  readonly path: string;
}

interface CssSegment {
  readonly start: number;
  readonly text: string;
}

interface BlockContext {
  readonly keyframes: boolean;
  readonly style: boolean;
}

interface GeneratedSection {
  readonly end: number;
  readonly name: string;
  readonly start: number;
}

const hiddenTextPattern =
  /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/gu;
const whitespacePattern = /\S/u;
const layerAtRulePattern = /@layer(?![-\w])/giu;
const atRuleNamePattern = /^@(?<name>[-\w]+)/u;
const leadingAttributePattern = /^\[\s*(?<attribute>[^\s\]~|^$*=]+)/u;
const attributeTokenPattern = /\[\s*(?<name>[^\s\]~|^$*=]+)/gu;
const whereFunctionStartPattern = /:where\(/giu;
const cssPropertyPattern = /^-{0,2}[_a-z][-_a-z\d]*$/iu;
const hexColorPattern =
  /#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{4}\b|#[\da-f]{3}\b/giu;
const colorFunctionPattern =
  /(?<![-\w])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/giu;
const designLengthPattern =
  /(?<![-\w])(?<amount>-?(?:\d+(?:\.\d+)?|\.\d+))(?:px|rem|em)\b/giu;
const urlBodyStartPattern = /(?<![-\w])url\(/giu;
const generatedMarkerPattern =
  /\/\*\s*ui-m3e:generated\s+(?<action>start|end)\s+(?<name>[-a-z\d]+)\s*\*\//gu;

const positionAt = (source: string, index: number) => {
  const before = source.slice(0, index);

  return {
    column: index - before.lastIndexOf("\n"),
    line: before.split("\n").length,
  };
};

const diagnosticAt = (
  source: string,
  path: string,
  index: number,
  message: string
): CssDiagnostic => {
  const position = positionAt(source, index);

  return { column: position.column, line: position.line, message, path };
};

const generatedSections = (
  source: string,
  path: string,
  diagnostics: CssDiagnostic[]
): readonly GeneratedSection[] => {
  const sections: GeneratedSection[] = [];
  const open = new Map<string, number>();

  for (const match of source.matchAll(generatedMarkerPattern)) {
    const action = match.groups?.action;
    const name = match.groups?.name ?? "";

    if (action === "start") {
      if (open.size > 0) {
        diagnostics.push(
          diagnosticAt(
            source,
            path,
            match.index,
            "generated sections must not nest"
          )
        );
      } else {
        open.set(name, match.index);
      }

      continue;
    }

    const start = open.get(name);

    if (start === undefined) {
      diagnostics.push(
        diagnosticAt(
          source,
          path,
          match.index,
          `generated section "${name}" ends without a matching start`
        )
      );
      continue;
    }

    open.delete(name);
    sections.push({
      end: match.index + match[0].length,
      name,
      start,
    });
  }

  for (const [name, start] of open) {
    diagnostics.push(
      diagnosticAt(
        source,
        path,
        start,
        `generated section "${name}" starts without a matching end`
      )
    );
  }

  return sections;
};

const inGeneratedSection = (
  sections: readonly GeneratedSection[],
  index: number
): boolean =>
  sections.some((section) => index >= section.start && index < section.end);

const maskCss = (source: string): string =>
  source.replaceAll(hiddenTextPattern, (text) =>
    text.replaceAll(/[^\n]/gu, " ")
  );

const firstNonWhitespace = (
  text: string,
  start: number,
  end: number
): number => {
  const match = whitespacePattern.exec(text.slice(start, end));

  return match === null ? end : start + match.index;
};

const splitSelectorList = (selector: string): CssSegment[] => {
  const segments: CssSegment[] = [];
  let roundDepth = 0;
  let segmentStart = 0;
  let squareDepth = 0;

  const append = (end: number): void => {
    const text = selector.slice(segmentStart, end);
    const leading = text.search(whitespacePattern);
    const trimmed = text.trim();

    if (leading !== -1 && trimmed !== "") {
      segments.push({ start: segmentStart + leading, text: trimmed });
    }
  };

  for (let index = 0; index < selector.length; index += 1) {
    const character = selector.charAt(index);

    if (character === "(") {
      roundDepth += 1;
    }

    if (character === ")" && roundDepth > 0) {
      roundDepth -= 1;
    }

    if (character === "[") {
      squareDepth += 1;
    }

    if (character === "]" && squareDepth > 0) {
      squareDepth -= 1;
    }

    if (character === "," && roundDepth === 0 && squareDepth === 0) {
      append(index);
      segmentStart = index + 1;
    }
  }

  append(selector.length);

  return segments;
};

const isMarkerFamilyAttribute = (name: string, marker: string): boolean =>
  name === marker ||
  uiM3eMarkerFamilySuffixes.some((suffix) => name === `${marker}-${suffix}`);

const startsWithMarker = (selector: string, marker: string): boolean => {
  const match = leadingAttributePattern.exec(selector);

  return (
    match !== null &&
    isMarkerFamilyAttribute(match.groups?.attribute.toLowerCase() ?? "", marker)
  );
};

const maskWhereFunctions = (selector: string): string => {
  const characters = selector.split("");

  for (const match of selector.matchAll(whereFunctionStartPattern)) {
    const [token] = match;
    const { index: whereStart } = match;
    const openParen = whereStart + token.length - 1;
    let depth = 0;
    let end = selector.length;

    for (let index = openParen; index < selector.length; index += 1) {
      const character = selector.charAt(index);

      if (character === "(") {
        depth += 1;
      }

      if (character === ")") {
        depth -= 1;

        if (depth === 0) {
          end = index + 1;
          break;
        }
      }
    }

    for (let index = whereStart; index < end; index += 1) {
      if (characters[index] !== "\n") {
        characters[index] = " ";
      }
    }
  }

  return characters.join("");
};

const unwrappedDataQualifierIndex = (
  selector: string,
  marker: string
): number | null => {
  const maskedSelector = maskWhereFunctions(selector);

  for (const match of maskedSelector.matchAll(attributeTokenPattern)) {
    const name = match.groups?.name.toLowerCase() ?? "";

    if (name.startsWith("data-") && !isMarkerFamilyAttribute(name, marker)) {
      return match.index;
    }
  }

  return null;
};

const selectorDiagnostics = (
  source: string,
  path: string,
  prelude: string,
  preludeStart: number,
  marker: string
): CssDiagnostic[] => {
  const diagnostics: CssDiagnostic[] = [];

  for (const selector of splitSelectorList(prelude)) {
    const absoluteStart = preludeStart + selector.start;

    if (!startsWithMarker(selector.text, marker)) {
      diagnostics.push(
        diagnosticAt(
          source,
          path,
          absoluteStart,
          `selector must start with the marker attribute [${marker}`
        )
      );
    }

    const qualifierIndex = unwrappedDataQualifierIndex(selector.text, marker);

    if (qualifierIndex !== null) {
      diagnostics.push(
        diagnosticAt(
          source,
          path,
          absoluteStart + qualifierIndex,
          "non-marker data-* qualifiers must be inside :where()"
        )
      );
    }
  }

  return diagnostics;
};

const maskUrlBodies = (value: string): string => {
  const characters = value.split("");

  const blank = (position: number): void => {
    if (characters[position] !== "\n") {
      characters[position] = " ";
    }
  };

  for (const match of value.matchAll(urlBodyStartPattern)) {
    let index = match.index + match[0].length;

    while (index < value.length) {
      const character = value.charAt(index);

      if (character === ")") {
        break;
      }

      blank(index);

      if (character === "\\" && index + 1 < value.length) {
        blank(index + 1);
        index += 2;
        continue;
      }

      index += 1;
    }
  }

  return characters.join("");
};

const literalDiagnostics = (
  source: string,
  path: string,
  value: string,
  valueStart: number,
  generated: readonly GeneratedSection[]
): CssDiagnostic[] => {
  const diagnostics: CssDiagnostic[] = [];
  const patterns = [hexColorPattern, colorFunctionPattern, designLengthPattern];
  const scanned = maskUrlBodies(value);

  for (const pattern of patterns) {
    for (const match of scanned.matchAll(pattern)) {
      const [literal] = match;
      const amount = match.groups?.amount;
      const literalStart = valueStart + match.index;

      if (
        inGeneratedSection(generated, literalStart) ||
        (pattern === designLengthPattern &&
          typeof amount === "string" &&
          Number(amount) === 0)
      ) {
        continue;
      }

      diagnostics.push(
        diagnosticAt(
          source,
          path,
          literalStart,
          `literal design value "${literal}" is forbidden outside generated sections`
        )
      );
    }
  }

  return diagnostics;
};

const inspectDeclaration = (
  source: string,
  masked: string,
  path: string,
  start: number,
  end: number,
  diagnostics: CssDiagnostic[],
  generated: readonly GeneratedSection[]
): void => {
  const first = firstNonWhitespace(masked, start, end);
  const colon = masked.indexOf(":", first);

  if (colon === -1 || colon >= end) {
    return;
  }

  const property = masked.slice(first, colon).trim();

  if (!cssPropertyPattern.test(property)) {
    return;
  }

  diagnostics.push(
    ...literalDiagnostics(
      source,
      path,
      masked.slice(colon + 1, end),
      colon + 1,
      generated
    )
  );
};

const atRuleName = (prelude: string): string => {
  const match = atRuleNamePattern.exec(prelude.trimStart());

  return match?.groups?.name.toLowerCase() ?? "";
};

const inspectSegmentEnd = (
  source: string,
  masked: string,
  path: string,
  stack: readonly BlockContext[],
  start: number,
  end: number,
  diagnostics: CssDiagnostic[],
  generated: readonly GeneratedSection[]
): void => {
  if (stack.at(-1)?.style === true) {
    inspectDeclaration(
      source,
      masked,
      path,
      start,
      end,
      diagnostics,
      generated
    );
  }
};

const openBlock = (
  source: string,
  masked: string,
  path: string,
  stack: BlockContext[],
  marker: string,
  start: number,
  end: number,
  diagnostics: CssDiagnostic[]
): void => {
  const preludeStart = firstNonWhitespace(masked, start, end);
  const prelude = masked.slice(preludeStart, end);
  const name = atRuleName(prelude);
  const parentKeyframes = stack.at(-1)?.keyframes ?? false;
  const keyframes =
    parentKeyframes || name === "keyframes" || name.endsWith("-keyframes");
  const styleRule = name === "";
  const style = styleRule || ((stack.at(-1)?.style ?? false) && !keyframes);

  if (styleRule && !keyframes) {
    diagnostics.push(
      ...selectorDiagnostics(source, path, prelude, preludeStart, marker)
    );
  }

  stack.push({ keyframes, style });
};

export const inspectCss = (
  source: string,
  path: string,
  marker: string
): CssDiagnostic[] => {
  const diagnostics: CssDiagnostic[] = [];
  const generated = generatedSections(source, path, diagnostics);
  const masked = maskCss(source);
  const stack: BlockContext[] = [];
  let roundDepth = 0;
  let segmentStart = 0;
  let squareDepth = 0;

  for (const match of masked.matchAll(layerAtRulePattern)) {
    diagnostics.push(
      diagnosticAt(
        source,
        path,
        match.index,
        "@layer is forbidden; library styles must remain unlayered"
      )
    );
  }

  for (let index = 0; index < masked.length; index += 1) {
    const character = masked.charAt(index);

    if (character === "(") {
      roundDepth += 1;
      continue;
    }

    if (character === ")" && roundDepth > 0) {
      roundDepth -= 1;
      continue;
    }

    if (character === "[") {
      squareDepth += 1;
      continue;
    }

    if (character === "]" && squareDepth > 0) {
      squareDepth -= 1;
      continue;
    }

    if (roundDepth !== 0 || squareDepth !== 0) {
      continue;
    }

    if (character === ";") {
      inspectSegmentEnd(
        source,
        masked,
        path,
        stack,
        segmentStart,
        index,
        diagnostics,
        generated
      );
      segmentStart = index + 1;
      continue;
    }

    if (character === "{") {
      openBlock(
        source,
        masked,
        path,
        stack,
        marker,
        segmentStart,
        index,
        diagnostics
      );
      segmentStart = index + 1;
      continue;
    }

    if (character === "}") {
      inspectSegmentEnd(
        source,
        masked,
        path,
        stack,
        segmentStart,
        index,
        diagnostics,
        generated
      );
      stack.pop();
      segmentStart = index + 1;
    }
  }

  return diagnostics;
};
