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

const hiddenTextPattern =
  /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/gu;
const whitespacePattern = /\S/u;
const layerAtRulePattern = /@layer(?![-\w])/giu;
const atRuleNamePattern = /^@(?<name>[-\w]+)/u;
const leadingAttributePattern = /^\[\s*(?<attribute>[^\s\]~|^$*=]+)/u;
const attributeTokenPattern = /\[\s*(?<name>[^\s\]~|^$*=]+)/gu;
const whereFunctionPattern = /:where\([^()]*\)/giu;
const cssPropertyPattern = /^-{0,2}[_a-z][-_a-z\d]*$/iu;
const hexColorPattern =
  /#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{4}\b|#[\da-f]{3}\b/giu;
const colorFunctionPattern =
  /(?<![-\w])(?:color-mix|light-dark|rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/giu;
const designLengthPattern =
  /(?<![-\w])(?<amount>-?(?:\d+(?:\.\d+)?|\.\d+))(?:px|rem|em)\b/giu;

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

const startsWithMarker = (selector: string, marker: string): boolean => {
  const match = leadingAttributePattern.exec(selector);

  return match !== null && match.groups?.attribute.toLowerCase() === marker;
};

const unwrappedDataQualifierIndex = (
  selector: string,
  marker: string
): number | null => {
  const unwrapped = selector.replaceAll(whereFunctionPattern, "");

  for (const match of unwrapped.matchAll(attributeTokenPattern)) {
    const name = match.groups?.name.toLowerCase() ?? "";

    if (name.startsWith("data-") && name !== marker) {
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

const literalDiagnostics = (
  source: string,
  path: string,
  value: string,
  valueStart: number
): CssDiagnostic[] => {
  const diagnostics: CssDiagnostic[] = [];
  const patterns = [hexColorPattern, colorFunctionPattern, designLengthPattern];

  for (const pattern of patterns) {
    for (const match of value.matchAll(pattern)) {
      const [literal] = match;
      const amount = match.groups?.amount;

      if (
        pattern === designLengthPattern &&
        typeof amount === "string" &&
        Number(amount) === 0
      ) {
        continue;
      }

      diagnostics.push(
        diagnosticAt(
          source,
          path,
          valueStart + match.index,
          `literal design value "${literal}" is forbidden outside custom properties and generated stylesheets`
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
  diagnostics: CssDiagnostic[]
): void => {
  const first = firstNonWhitespace(masked, start, end);
  const colon = masked.indexOf(":", first);

  if (colon === -1 || colon >= end) {
    return;
  }

  const property = masked.slice(first, colon).trim();

  if (!cssPropertyPattern.test(property) || property.startsWith("--")) {
    return;
  }

  diagnostics.push(
    ...literalDiagnostics(source, path, masked.slice(colon + 1, end), colon + 1)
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
  diagnostics: CssDiagnostic[]
): void => {
  if (stack.at(-1)?.style === true) {
    inspectDeclaration(source, masked, path, start, end, diagnostics);
  }
};

export const inspectCss = (
  source: string,
  path: string,
  marker: string
): CssDiagnostic[] => {
  const diagnostics: CssDiagnostic[] = [];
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
        diagnostics
      );
      segmentStart = index + 1;
      continue;
    }

    if (character === "{") {
      const preludeStart = firstNonWhitespace(masked, segmentStart, index);
      const prelude = masked.slice(preludeStart, index);
      const name = atRuleName(prelude);
      const parentKeyframes = stack.at(-1)?.keyframes ?? false;
      const keyframes =
        parentKeyframes || name === "keyframes" || name.endsWith("-keyframes");
      const style = name === "";

      if (style && !keyframes) {
        diagnostics.push(
          ...selectorDiagnostics(source, path, prelude, preludeStart, marker)
        );
      }

      stack.push({ keyframes, style });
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
        diagnostics
      );
      stack.pop();
      segmentStart = index + 1;
    }
  }

  return diagnostics;
};
