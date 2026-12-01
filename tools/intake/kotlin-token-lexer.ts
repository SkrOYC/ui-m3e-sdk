export type LexerTokenKind = "eof" | "identifier" | "number" | "symbol";

export interface LexerToken {
  readonly column: number;
  readonly endOffset: number;
  readonly kind: LexerTokenKind;
  readonly line: number;
  readonly offset: number;
  readonly text: string;
}

interface LexerState {
  column: number;
  index: number;
  line: number;
}

const identifierStartPattern = /[A-Za-z_]/u;
const identifierPartPattern = /[A-Za-z0-9_]/u;
const digitPattern = /[0-9]/u;
const whitespacePattern = /\s/u;
const singleCharacterSymbols = new Set([
  "@",
  "(",
  ")",
  "{",
  "}",
  ",",
  ".",
  "=",
  ":",
  "?",
  "-",
]);

const lexerError = (
  path: string,
  line: number,
  column: number,
  message: string
): Error => new Error(`${path}:${String(line)}:${String(column)} ${message}`);

const characterAt = (
  source: string,
  state: LexerState,
  offset: number
): string => source.charAt(state.index + offset);

const advance = (source: string, state: LexerState, count: number): void => {
  for (let step = 0; step < count; step += 1) {
    if (source.charAt(state.index) === "\n") {
      state.line += 1;
      state.column = 1;
    } else {
      state.column += 1;
    }

    state.index += 1;
  }
};

const tokenAt = (
  source: string,
  state: LexerState,
  kind: LexerTokenKind,
  startColumn: number,
  startLine: number,
  startOffset: number
): LexerToken => ({
  column: startColumn,
  endOffset: state.index,
  kind,
  line: startLine,
  offset: startOffset,
  text: source.slice(startOffset, state.index),
});

const skipLineComment = (source: string, state: LexerState): void => {
  while (
    state.index < source.length &&
    characterAt(source, state, 0) !== "\n"
  ) {
    advance(source, state, 1);
  }
};

const skipBlockComment = (
  source: string,
  state: LexerState,
  path: string
): void => {
  const commentColumn = state.column;
  const commentLine = state.line;
  advance(source, state, 2);

  while (state.index < source.length) {
    if (
      characterAt(source, state, 0) === "*" &&
      characterAt(source, state, 1) === "/"
    ) {
      advance(source, state, 2);
      return;
    }

    advance(source, state, 1);
  }

  throw lexerError(
    path,
    commentLine,
    commentColumn,
    "unterminated block comment"
  );
};

const lexIdentifier = (source: string, state: LexerState): LexerToken => {
  const startColumn = state.column;
  const startLine = state.line;
  const startOffset = state.index;

  while (identifierPartPattern.test(characterAt(source, state, 0))) {
    advance(source, state, 1);
  }

  return tokenAt(
    source,
    state,
    "identifier",
    startColumn,
    startLine,
    startOffset
  );
};

const lexNumber = (source: string, state: LexerState): LexerToken => {
  const startColumn = state.column;
  const startLine = state.line;
  const startOffset = state.index;

  while (digitPattern.test(characterAt(source, state, 0))) {
    advance(source, state, 1);
  }

  if (
    characterAt(source, state, 0) === "." &&
    digitPattern.test(characterAt(source, state, 1))
  ) {
    advance(source, state, 1);

    while (digitPattern.test(characterAt(source, state, 0))) {
      advance(source, state, 1);
    }
  }

  if (characterAt(source, state, 0) === "f") {
    advance(source, state, 1);
  }

  return tokenAt(source, state, "number", startColumn, startLine, startOffset);
};

const lexSymbol = (source: string, state: LexerState): LexerToken | null => {
  const startColumn = state.column;
  const startLine = state.line;
  const startOffset = state.index;
  const character = characterAt(source, state, 0);

  if (character === "?" && characterAt(source, state, 1) === ":") {
    advance(source, state, 2);
    return tokenAt(
      source,
      state,
      "symbol",
      startColumn,
      startLine,
      startOffset
    );
  }

  if (!singleCharacterSymbols.has(character)) {
    return null;
  }

  advance(source, state, 1);
  return tokenAt(source, state, "symbol", startColumn, startLine, startOffset);
};

const lexNonTriviaToken = (
  source: string,
  state: LexerState
): LexerToken | null => {
  const character = characterAt(source, state, 0);

  if (identifierStartPattern.test(character)) {
    return lexIdentifier(source, state);
  }

  if (digitPattern.test(character)) {
    return lexNumber(source, state);
  }

  return lexSymbol(source, state);
};

export const lexKotlinTokens = (source: string, path: string): LexerToken[] => {
  const tokens: LexerToken[] = [];
  const state: LexerState = { column: 1, index: 0, line: 1 };

  while (state.index < source.length) {
    const character = characterAt(source, state, 0);

    if (whitespacePattern.test(character)) {
      advance(source, state, 1);
      continue;
    }

    if (character === "/" && characterAt(source, state, 1) === "/") {
      skipLineComment(source, state);
      continue;
    }

    if (character === "/" && characterAt(source, state, 1) === "*") {
      skipBlockComment(source, state, path);
      continue;
    }

    const token = lexNonTriviaToken(source, state);

    if (token === null) {
      throw lexerError(
        path,
        state.line,
        state.column,
        `unsupported character ${JSON.stringify(character)} in token source`
      );
    }

    tokens.push(token);
  }

  tokens.push({
    column: state.column,
    endOffset: state.index,
    kind: "eof",
    line: state.line,
    offset: state.index,
    text: "",
  });

  return tokens;
};
