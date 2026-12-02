import type { ComponentDescription } from "../../packages/core/dist/descriptions/index.js";

export const componentTitle = (description: ComponentDescription): string =>
  description.name.charAt(0).toUpperCase() +
  description.name.slice(1).replaceAll("-", " ");

const code = (value: unknown): string =>
  `\`${String(value).replaceAll("|", "\\|")}\``;

const table = (headings: string[], rows: string[][]): string =>
  [headings, headings.map(() => "---"), ...rows]
    .map((cells) => `| ${cells.join(" | ")} |`)
    .join("\n");

export const text = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("{", "&#123;")
    .replaceAll("}", "&#125;")
    .replaceAll("|", "&#124;")
    .replaceAll("\n", " ");

export const renderReference = (description: ComponentDescription): string => {
  const { agent, attributes, cases, forms, options, parts, rules, status } =
    description;
  return [
    `Status: ${code(status)}.`,
    "## Options",
    options.length === 0
      ? "The description declares no shared appearance options."
      : table(
          ["Option", "Allowed values", "Default", "Description"],
          options.map((option) => [
            code(option.name),
            option.values.map(code).join(", "),
            code(option.default),
            text(option.description ?? ""),
          ])
        ),
    "## Parts",
    table(
      ["Part", "Marker", "Source", "Root", "Description"],
      parts.map((part) => [
        code(part.name),
        code(part.marker),
        code(part.source),
        part.root === true ? "Yes" : "",
        text(part.description ?? ""),
      ])
    ),
    "## Option attributes",
    attributes.length === 0
      ? "The description declares no option attributes."
      : table(
          ["Option", "Attribute", "Attribute values by option value"],
          attributes.map((attribute) => [
            code(attribute.option),
            code(attribute.attribute),
            attribute.values
              .map((entry) => `${code(entry.value)} → ${code(entry.attribute)}`)
              .join(", "),
          ])
        ),
    "## Forms by width",
    table(
      ["Compact", "Medium", "Expanded"],
      [[code(forms.compact), code(forms.medium), code(forms.expanded)]]
    ),
    "## Validation rules",
    rules.length === 0
      ? "The description declares no validation rules."
      : table(
          ["Rule", "Condition", "Report ID", "Safe default", "Description"],
          rules.map((rule) => [
            code(rule.name),
            text(rule.condition),
            code(rule.reportId),
            code(JSON.stringify(rule.safeDefault)),
            text(rule.description ?? ""),
          ])
        ),
    "## Operating Agent actions",
    agent.length === 0
      ? "The description declares no Operating Agent actions."
      : agent
          .map((action) =>
            [
              `### ${action.name}`,
              text(action.description),
              action.parameters.length === 0
                ? "This action takes no parameters."
                : table(
                    [
                      "Parameter",
                      "Type",
                      "Required",
                      "Allowed values",
                      "Description",
                    ],
                    action.parameters.map((parameter) => [
                      code(parameter.name),
                      code(parameter.type),
                      parameter.required ? "Yes" : "No",
                      parameter.values?.map(code).join(", ") ?? "",
                      text(parameter.description ?? ""),
                    ])
                  ),
            ].join("\n\n")
          )
          .join("\n\n"),
    "## Description cases",
    table(
      ["Case", "Options", "Parts", "Description"],
      cases.map((example) => [
        text(example.name),
        code(JSON.stringify(example.options)),
        example.parts === undefined ? "" : code(JSON.stringify(example.parts)),
        text(example.description ?? ""),
      ])
    ),
  ].join("\n\n");
};

export const renderStatusTable = (
  descriptions: readonly ComponentDescription[]
): string =>
  table(
    ["Component Family", "Status"],
    descriptions
      .filter((description) => description.name !== "icon-button")
      .map((description) => {
        if (description.name === "button") {
          const variants = descriptions.filter(
            ({ name }) => name === "button" || name === "icon-button"
          );
          const statuses = variants.map(
            (variant) =>
              `[${componentTitle(variant)}](../components/${variant.name}/) · ${code(variant.status)}`
          );
          return ["Button", statuses.join("<br />")];
        }
        return [
          `[${componentTitle(description)}](../components/${description.name}/)`,
          code(description.status),
        ];
      })
  );
