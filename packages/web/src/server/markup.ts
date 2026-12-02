export interface MarkupElement {
  readonly tag: string;
  readonly attributes?: Readonly<Record<string, string | undefined>>;
  readonly children?: readonly MarkupNode[];
}

export type MarkupNode = MarkupElement | string;

const tagName = /^[a-z][a-z\d-]*$/iu;
const attributeName = /^[a-z_][a-z_\d.:-]*$/iu;
const escapePattern = /[&<>"'\r]/gu;
const escapedCharacters: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&#39;",
  "<": "&lt;",
  ">": "&gt;",
  "\r": "&#13;",
};

const voidTags = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

const unsupportedTags = new Set([
  "iframe",
  "noembed",
  "noframes",
  "noscript",
  "plaintext",
  "script",
  "style",
  "template",
  "xmp",
]);

const escapeMarkup = (value: string): string =>
  value.replaceAll(escapePattern, (character) => escapedCharacters[character]);

// Keep tag names, attribute names, and URL-bearing values in trusted component code.
export const renderMarkup = (node: MarkupNode): string => {
  if (typeof node === "string") {
    return escapeMarkup(node);
  }

  const tag = node.tag.toLowerCase();
  if (!tagName.test(node.tag) || unsupportedTags.has(tag)) {
    throw new TypeError(`unsupported markup tag ${node.tag}`);
  }

  let attributes = "";
  for (const [name, value] of Object.entries(node.attributes ?? {})) {
    if (value !== undefined) {
      const lowerName = name.toLowerCase();
      if (
        !attributeName.test(name) ||
        lowerName.startsWith("on") ||
        lowerName === "srcdoc"
      ) {
        throw new TypeError(`unsupported markup attribute ${name}`);
      }
      attributes += ` ${name}="${escapeMarkup(value)}"`;
    }
  }

  const start = `<${node.tag}${attributes}>`;
  if (voidTags.has(tag)) {
    if ((node.children?.length ?? 0) > 0) {
      throw new TypeError(
        `void markup element ${node.tag} cannot have children`
      );
    }
    return start;
  }

  return `${start}${node.children?.map(renderMarkup).join("") ?? ""}</${node.tag}>`;
};

export const renderAheadOfTime = (nodes: readonly MarkupNode[]): string =>
  nodes.map(renderMarkup).join("");
