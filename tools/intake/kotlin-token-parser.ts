import { lexKotlinTokens } from "./kotlin-token-lexer.ts";
import type { LexerToken } from "./kotlin-token-lexer.ts";

export interface NumberExpression {
  readonly endOffset: number;
  readonly kind: "number";
  readonly negative: boolean;
  readonly numericValue: number;
  readonly offset: number;
  readonly suffix: "f" | null;
  readonly text: string;
  readonly unit: "dp" | "sp" | null;
}

export interface ReferenceExpression {
  readonly endOffset: number;
  readonly kind: "reference";
  readonly offset: number;
  readonly path: readonly string[];
}

export interface LiteralExpression {
  readonly endOffset: number;
  readonly kind: "literal";
  readonly literal: "false" | "null" | "true";
  readonly offset: number;
}

export interface CallArgument {
  readonly name: string | null;
  readonly value: Expression;
}

export interface CallExpression {
  readonly arguments: readonly CallArgument[];
  readonly callee: ReferenceExpression;
  readonly endOffset: number;
  readonly kind: "call";
  readonly offset: number;
}

export interface ElvisExpression {
  readonly endOffset: number;
  readonly fallback: Expression;
  readonly kind: "elvis";
  readonly offset: number;
  readonly value: Expression;
}

export type Expression =
  | CallExpression
  | ElvisExpression
  | LiteralExpression
  | NumberExpression
  | ReferenceExpression;

export interface ConstructorParameter {
  readonly defaultExpression: Expression | null;
  readonly name: string;
  readonly typeName: string;
}

export interface ParsedObject {
  readonly constructorParameters: readonly ConstructorParameter[];
  readonly kind: "class" | "object";
  readonly line: number;
  readonly name: string;
}

export interface PropertyDeclaration {
  readonly assignment: "constant" | "getter" | "value";
  readonly column: number;
  readonly declaredType: string | null;
  readonly expression: Expression;
  readonly expressionSource: string;
  readonly filePath: string;
  readonly line: number;
  readonly objectName: string | null;
  readonly property: string;
}

export interface ValueClassDeclaration {
  readonly name: string;
  readonly parameterName: string;
  readonly parameterType: string;
}

export interface ParsedTokenFile {
  readonly declarations: readonly PropertyDeclaration[];
  readonly imports: readonly string[];
  readonly objects: readonly ParsedObject[];
  readonly packageName: string;
  readonly path: string;
  readonly valueClasses: readonly ValueClassDeclaration[];
  readonly version: string | null;
}

const expectedPackageName = "androidx.compose.material3.tokens";
const versionPattern = /^\/\/\s*version:\s*(?<version>\S+)\s*$/gimu;

export const parseTokenFile = (
  source: string,
  path: string
): ParsedTokenFile => {
  const tokens = lexKotlinTokens(source, path);
  const endToken = tokens.at(-1);

  if (endToken === undefined) {
    throw new Error(`${path}: lexer produced no tokens`);
  }

  let position = 0;

  const peek = (ahead = 0): LexerToken => {
    const token = tokens[position + ahead];

    if (token === undefined) {
      return endToken;
    }

    return token;
  };

  const previous = (): LexerToken => {
    const token = tokens[position - 1];

    if (token === undefined) {
      return peek();
    }

    return token;
  };

  const fail = (token: LexerToken, message: string): never => {
    throw new Error(
      `${path}:${String(token.line)}:${String(token.column)} ${message}`
    );
  };

  const consume = (): LexerToken => {
    const token = peek();

    if (token.kind === "eof") {
      fail(token, "unexpected end of token file");
    }

    position += 1;
    return token;
  };

  const atText = (text: string): boolean => peek().text === text;

  const matchText = (text: string): boolean => {
    if (!atText(text)) {
      return false;
    }

    consume();
    return true;
  };

  const expectText = (text: string): LexerToken => {
    const token = peek();

    if (token.text !== text) {
      fail(token, `expected ${text}, found ${JSON.stringify(token.text)}`);
    }

    return consume();
  };

  const expectIdentifier = (expected?: string): LexerToken => {
    const token = peek();

    if (token.kind !== "identifier") {
      fail(
        token,
        `expected an identifier, found ${JSON.stringify(token.text)}`
      );
    }

    if (expected !== undefined && token.text !== expected) {
      fail(token, `expected ${expected}, found ${token.text}`);
    }

    return consume();
  };

  const parseQualifiedName = (): string => {
    const parts = [expectIdentifier().text];

    while (matchText(".")) {
      parts.push(expectIdentifier().text);
    }

    return parts.join(".");
  };

  const parseTypeName = (): string => {
    const typeName = parseQualifiedName();
    return matchText("?") ? `${typeName}?` : typeName;
  };

  const numberFrom = (
    firstToken: LexerToken,
    negative: boolean
  ): NumberExpression => {
    const suffix = firstToken.text.endsWith("f") ? "f" : null;
    const unsignedText =
      suffix === null ? firstToken.text : firstToken.text.slice(0, -1);
    const numericValue = Number(unsignedText) * (negative ? -1 : 1);
    let { endOffset } = firstToken;
    let unit: "dp" | "sp" | null = null;

    if (peek().text === "." && peek(1).kind === "identifier") {
      const unitToken = peek(1);

      if (unitToken.text !== "dp" && unitToken.text !== "sp") {
        fail(unitToken, `unsupported numeric unit ${unitToken.text}`);
      }

      consume();
      consume();
      ({ endOffset } = unitToken);
      unit = unitToken.text === "dp" ? "dp" : "sp";
    }

    return {
      endOffset,
      kind: "number",
      negative,
      numericValue,
      offset: firstToken.offset,
      suffix,
      text: `${negative ? "-" : ""}${firstToken.text}`,
      unit,
    };
  };

  const parsePrimary = (): Expression => {
    const token = peek();

    if (token.text === "-") {
      consume();
      const numberToken = peek();

      if (numberToken.kind !== "number") {
        fail(numberToken, "expected a number after unary minus");
      }

      consume();
      return numberFrom(numberToken, true);
    }

    if (token.kind === "number") {
      consume();
      return numberFrom(token, false);
    }

    if (token.text === "(") {
      consume();
      const expression = parseExpression();
      expectText(")");
      return expression;
    }

    if (token.kind !== "identifier") {
      fail(
        token,
        `expected an expression, found ${JSON.stringify(token.text)}`
      );
    }

    if (
      token.text === "false" ||
      token.text === "null" ||
      token.text === "true"
    ) {
      consume();
      return {
        endOffset: token.endOffset,
        kind: "literal",
        literal: token.text,
        offset: token.offset,
      };
    }

    const first = consume();
    const referencePath = [first.text];
    let { endOffset } = first;

    while (matchText(".")) {
      const part = expectIdentifier();
      referencePath.push(part.text);
      ({ endOffset } = part);
    }

    const reference: ReferenceExpression = {
      endOffset,
      kind: "reference",
      offset: first.offset,
      path: referencePath,
    };

    if (!matchText("(")) {
      return reference;
    }

    const callArguments: CallArgument[] = [];

    while (!atText(")")) {
      let argumentName: string | null = null;

      if (peek().kind === "identifier" && peek(1).text === "=") {
        argumentName = consume().text;
        expectText("=");
      }

      callArguments.push({ name: argumentName, value: parseExpression() });

      if (!matchText(",")) {
        break;
      }
    }

    const closing = expectText(")");

    return {
      arguments: callArguments,
      callee: reference,
      endOffset: closing.endOffset,
      kind: "call",
      offset: first.offset,
    };
  };

  const parseExpression = (): Expression => {
    const value = parsePrimary();

    if (!matchText("?:")) {
      return value;
    }

    const fallback = parseExpression();

    return {
      endOffset: fallback.endOffset,
      fallback,
      kind: "elvis",
      offset: value.offset,
      value,
    };
  };

  const parseExpressionWithSource = (): {
    readonly expression: Expression;
    readonly sourceText: string;
  } => {
    const start = peek().offset;
    const expression = parseExpression();
    const end = previous().endOffset;
    const sourceText = source.slice(start, end).replaceAll(/\s+/gu, " ");

    return { expression, sourceText };
  };

  const parseConstructorParameters = (): ConstructorParameter[] => {
    const parameters: ConstructorParameter[] = [];

    if (!matchText("(")) {
      return parameters;
    }

    while (!atText(")")) {
      expectIdentifier("val");
      const name = expectIdentifier().text;
      expectText(":");
      const typeName = parseTypeName();
      let defaultExpression: Expression | null = null;

      if (matchText("=")) {
        defaultExpression = parseExpression();
      }

      parameters.push({ defaultExpression, name, typeName });

      if (!matchText(",")) {
        break;
      }
    }

    expectText(")");
    return parameters;
  };

  const parseProperty = (objectName: string | null): PropertyDeclaration => {
    const first = peek();
    const constant = matchText("const");

    matchText("inline");
    expectIdentifier("val");
    const property = expectIdentifier().text;
    let declaredType: string | null = null;

    if (matchText(":")) {
      declaredType = parseTypeName();
    }

    if (matchText("=")) {
      const parsed = parseExpressionWithSource();

      return {
        assignment: constant ? "constant" : "value",
        column: first.column,
        declaredType,
        expression: parsed.expression,
        expressionSource: parsed.sourceText,
        filePath: path,
        line: first.line,
        objectName,
        property,
      };
    }

    matchText("inline");
    expectIdentifier("get");
    expectText("(");
    expectText(")");
    expectText("=");
    const parsed = parseExpressionWithSource();

    return {
      assignment: constant ? "constant" : "getter",
      column: first.column,
      declaredType,
      expression: parsed.expression,
      expressionSource: parsed.sourceText,
      filePath: path,
      line: first.line,
      objectName,
      property,
    };
  };

  const parseObjectBody = (
    objectName: string,
    declarations: PropertyDeclaration[]
  ): void => {
    while (!atText("}")) {
      if (peek().kind === "eof") {
        fail(peek(), `unterminated object ${objectName}`);
      }

      if (
        peek().text !== "const" &&
        peek().text !== "inline" &&
        peek().text !== "val"
      ) {
        fail(
          peek(),
          `unsupported member form in ${objectName}: ${JSON.stringify(peek().text)}`
        );
      }

      declarations.push(parseProperty(objectName));
    }

    expectText("}");
  };

  const parseValueClass = (): ValueClassDeclaration => {
    expectText("@");
    expectIdentifier("JvmInline");
    expectIdentifier("internal");
    expectIdentifier("value");
    expectIdentifier("class");
    const name = expectIdentifier().text;
    expectText("(");
    expectIdentifier("val");
    const parameterName = expectIdentifier().text;
    expectText(":");
    const parameterType = parseTypeName();
    expectText(")");

    return { name, parameterName, parameterType };
  };

  expectIdentifier("package");
  const packageName = parseQualifiedName();
  const imports: string[] = [];

  while (atText("import")) {
    consume();
    imports.push(parseQualifiedName());
  }

  const declarations: PropertyDeclaration[] = [];
  const objects: ParsedObject[] = [];
  const valueClasses: ValueClassDeclaration[] = [];

  while (peek().kind !== "eof") {
    if (atText("@")) {
      valueClasses.push(parseValueClass());
      continue;
    }

    expectIdentifier("internal");

    if (matchText("object")) {
      const nameToken = expectIdentifier();
      objects.push({
        constructorParameters: [],
        kind: "object",
        line: nameToken.line,
        name: nameToken.text,
      });
      expectText("{");
      parseObjectBody(nameToken.text, declarations);
      continue;
    }

    if (matchText("class")) {
      const nameToken = expectIdentifier();
      const constructorParameters = parseConstructorParameters();
      objects.push({
        constructorParameters,
        kind: "class",
        line: nameToken.line,
        name: nameToken.text,
      });
      expectText("{");
      parseObjectBody(nameToken.text, declarations);
      continue;
    }

    if (atText("val")) {
      declarations.push(parseProperty(null));
      continue;
    }

    fail(peek(), `unsupported top-level form ${JSON.stringify(peek().text)}`);
  }

  if (packageName !== expectedPackageName) {
    throw new Error(`${path}: unexpected package ${packageName}`);
  }

  const [versionMatch] = [...source.matchAll(versionPattern)];

  return {
    declarations,
    imports,
    objects,
    packageName,
    path,
    valueClasses,
    version: versionMatch?.groups?.version ?? null,
  };
};
