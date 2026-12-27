import type {
  ComponentDescription,
  ComponentOption,
  ComponentOptionScalar,
} from "./schema.js";

const dataAttributePattern = /^data-[a-z][a-z\d]*(?:-[a-z\d]+)*$/u;
const kebabCasePattern = /^[a-z][a-z\d]*(?:-[a-z\d]+)*$/u;

const fail = (message: string): never => {
  throw new TypeError(`invalid component description: ${message}`);
};

const requireText = (value: string, label: string): void => {
  if (value.trim().length === 0) {
    fail(`${label} must not be empty`);
  }
};

const requireUnique = (values: readonly string[], label: string): void => {
  if (new Set(values).size !== values.length) {
    fail(`${label} must be unique`);
  }
};

const isOptionScalar = (value: unknown): value is ComponentOptionScalar =>
  value === null ||
  typeof value === "string" ||
  typeof value === "boolean" ||
  (typeof value === "number" && Number.isFinite(value));

const sameScalar = (
  first: ComponentOptionScalar,
  second: ComponentOptionScalar
): boolean => Object.is(first, second);

const validateOption = (option: ComponentOption, index: number): void => {
  const label = `options[${String(index)}]`;

  requireText(option.name, `${label}.name`);

  if (option.values.length === 0) {
    fail(`${label}.values must not be empty`);
  }

  for (const value of option.values) {
    if (!isOptionScalar(value)) {
      fail(
        `${label}.values must contain only finite strings, numbers, booleans, or null`
      );
    }
  }

  if (
    option.values.some(
      (value, position) =>
        option.values.findIndex((candidate) => sameScalar(candidate, value)) !==
        position
    )
  ) {
    fail(`${label}.values must be unique`);
  }

  if (
    !option.values.some((value) => sameScalar(value, option.default)) ||
    !isOptionScalar(option.default)
  ) {
    fail(`${label}.default must be one of its declared values`);
  }
};

const validateAttributes = (description: ComponentDescription): void => {
  const optionNames = description.options.map((option) => option.name);
  const attributeOptions = description.attributes.map(
    (attribute) => attribute.option
  );

  requireUnique(attributeOptions, "attribute option names");
  requireUnique(
    description.attributes.map((attribute) => attribute.attribute),
    "attribute names"
  );

  if (
    attributeOptions.length !== optionNames.length ||
    !attributeOptions.every((option) => optionNames.includes(option)) ||
    !optionNames.every((option) => attributeOptions.includes(option))
  ) {
    fail("attributes must describe exactly the declared options");
  }

  for (const attribute of description.attributes) {
    const label = `attributes for ${attribute.option}`;
    const foundOption = description.options.find(
      (candidate) => candidate.name === attribute.option
    );

    if (foundOption === undefined) {
      throw new TypeError(
        `invalid component description: ${label} has no matching option`
      );
    }

    const option = foundOption;

    if (!dataAttributePattern.test(attribute.attribute)) {
      fail(`${label}.attribute must be a lowercase data-* attribute`);
    }

    requireUnique(
      attribute.values.map((entry) => entry.attribute),
      `${label} serialized values`
    );

    for (const entry of attribute.values) {
      requireText(entry.attribute, `${label} serialized value`);

      if (
        !isOptionScalar(entry.value) ||
        !option.values.some((value) => sameScalar(value, entry.value))
      ) {
        fail(`${label} maps a value the option does not allow`);
      }
    }

    if (
      attribute.values.length !== option.values.length ||
      !option.values.every((value) =>
        attribute.values.some((entry) => sameScalar(entry.value, value))
      )
    ) {
      fail(`${label} must serialize exactly the option's allowed values`);
    }
  }
};

const validateParts = (description: ComponentDescription): void => {
  if (description.parts.length === 0) {
    fail("parts must not be empty");
  }

  requireUnique(
    description.parts.map((part) => part.name),
    "part names"
  );
  requireUnique(
    description.parts.map((part) => part.marker),
    "part marker values"
  );

  for (const part of description.parts) {
    requireText(part.name, "part name");
    requireText(part.marker, `marker for part ${part.name}`);

    switch (part.source) {
      case "foundation-library":
      case "library": {
        break;
      }
      default: {
        const exhaustive = part.source satisfies never;
        fail(`part ${part.name} has an unknown source: ${String(exhaustive)}`);
      }
    }

    if (!kebabCasePattern.test(part.marker)) {
      fail(`marker for part ${part.name} must be lowercase kebab-case`);
    }

    if (part.root === true) {
      if (part.marker !== description.name) {
        fail(
          `root part ${part.name} must carry the component name as its marker`
        );
      }
    } else if (part.marker !== `${description.name}-${part.name}`) {
      fail(
        `marker for part ${part.name} must follow the <component>-<part> convention`
      );
    }
  }

  if (description.parts.filter((part) => part.root === true).length !== 1) {
    fail("exactly one part must be marked as the root part");
  }
};

const validateCases = (description: ComponentDescription): void => {
  if (description.cases.length === 0) {
    fail("cases must not be empty");
  }

  requireUnique(
    description.cases.map((componentCase) => componentCase.name),
    "case names"
  );

  for (const componentCase of description.cases) {
    requireText(componentCase.name, "case name");

    for (const [partName, example] of Object.entries(
      componentCase.parts ?? {}
    )) {
      if (!description.parts.some((part) => part.name === partName)) {
        fail(`case ${componentCase.name} uses undeclared part ${partName}`);
      }

      if (typeof example !== "string" || example.trim().length === 0) {
        fail(`case ${componentCase.name} part ${partName} must not be empty`);
      }
    }

    for (const [optionName, value] of Object.entries(componentCase.options)) {
      const foundOption = description.options.find(
        (candidate) => candidate.name === optionName
      );

      if (foundOption === undefined) {
        throw new TypeError(
          `invalid component description: case ${componentCase.name} uses undeclared option ${optionName}`
        );
      }

      const option = foundOption;

      if (
        !isOptionScalar(value) ||
        !option.values.some((allowed) => sameScalar(allowed, value))
      ) {
        fail(
          `case ${componentCase.name} uses an unavailable value for ${optionName}`
        );
      }
    }
  }
};

const validateRules = (description: ComponentDescription): void => {
  requireUnique(
    description.rules.map((rule) => rule.name),
    "rule names"
  );
  requireUnique(
    description.rules.map((rule) => rule.reportId),
    "rule report identifiers"
  );

  for (const rule of description.rules) {
    requireText(rule.name, "rule name");
    requireText(rule.condition, `condition for rule ${rule.name}`);
    requireText(rule.reportId, `report identifier for rule ${rule.name}`);

    if (!Object.hasOwn(rule, "safeDefault")) {
      fail(`rule ${rule.name} must carry a safe default`);
    }
  }
};

const validateAgent = (description: ComponentDescription): void => {
  requireUnique(
    description.agent.map((action) => action.name),
    "agent action names"
  );

  for (const action of description.agent) {
    requireText(action.name, "agent action name");
    requireText(
      action.description,
      `description for agent action ${action.name}`
    );
    requireUnique(
      action.parameters.map((parameter) => parameter.name),
      `parameters for agent action ${action.name}`
    );

    for (const parameter of action.parameters) {
      requireText(
        parameter.name,
        `parameter name for agent action ${action.name}`
      );

      if (parameter.values?.some((value) => !isOptionScalar(value)) === true) {
        fail(
          `parameter ${parameter.name} for agent action ${action.name} has an invalid value`
        );
      }
    }
  }
};

const validateDescription = (description: ComponentDescription): void => {
  requireText(description.name, "component name");

  if (!kebabCasePattern.test(description.name)) {
    fail("component name must be lowercase kebab-case");
  }

  requireUnique(
    description.options.map((option) => option.name),
    "option names"
  );

  for (const [index, option] of description.options.entries()) {
    validateOption(option, index);
  }

  validateAttributes(description);
  validateRules(description);
  validateParts(description);
  validateAgent(description);
  validateCases(description);

  for (const range of ["compact", "medium", "expanded"] as const) {
    requireText(description.forms[range], `forms.${range}`);
  }

  switch (description.status) {
    case "planned":
    case "preview":
    case "released": {
      break;
    }
    default: {
      const exhaustive = description.status satisfies never;
      fail(
        `status must be planned, preview, or released: ${String(exhaustive)}`
      );
    }
  }
};

const freezeDeep = <Value>(value: Value): Value => {
  if (typeof value !== "object" || value === null || Object.isFrozen(value)) {
    return value;
  }

  Object.freeze(value);

  for (const nested of Object.values(value)) {
    freezeDeep(nested);
  }

  return value;
};

export const defineComponentDescription = <
  const Description extends ComponentDescription,
>(
  description: Description
): Description => {
  validateDescription(description);

  return freezeDeep(description);
};
