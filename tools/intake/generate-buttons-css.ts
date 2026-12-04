import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const repository = new URL("../../", import.meta.url);
const reference = new URL("reference/values/generated/", repository);
const pinnedCommit = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";

const json = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(file, reference), "utf-8"));

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const corpus = json("comp-tokens.json");
const index = json("index.json");
if (
  !record(corpus) ||
  !Array.isArray(corpus.tokens) ||
  !record(index) ||
  !record(index.source) ||
  index.source.commit !== pinnedCommit ||
  typeof index.source.aggregateSha256 !== "string"
) {
  throw new TypeError(
    "Verify the pinned Material Button sources before regenerating."
  );
}

const { aggregateSha256 } = index.source;

interface Token {
  readonly property: string;
  readonly value: Readonly<Record<string, unknown>>;
}

const tokens = new Map<string, Token>();
for (const token of corpus.tokens) {
  if (
    record(token) &&
    typeof token.name === "string" &&
    typeof token.customProperty === "string" &&
    record(token.value)
  ) {
    tokens.set(token.name, {
      property: token.customProperty,
      value: token.value,
    });
  }
}

const valueFor = (component: string, name: string): string => {
  const key = `md.comp.${component}.${name}`;
  const token = tokens.get(key);
  if (token === undefined) {
    throw new TypeError(`Missing Material token ${key}`);
  }
  const { property, value } = token;
  const { kind, unit, numericValue, target } = value;
  let fallback: string;
  if (
    kind === "reference" &&
    typeof target === "string" &&
    target.startsWith("md.sys.")
  ) {
    fallback = `var(--${target.replaceAll(".", "-")})`;
  } else if (
    kind === "dimension" &&
    unit === "dp" &&
    typeof numericValue === "number"
  ) {
    fallback = `${String(numericValue)}px`;
  } else if (kind === "number" && typeof numericValue === "number") {
    fallback = String(numericValue);
  } else {
    throw new TypeError(`Unsupported Material token ${key}`);
  }
  return `var(${property}, ${fallback})`;
};

type Family = "button" | "icon-button";
type Declarations = Readonly<Record<string, string>>;
const sizes = ["x-small", "small", "medium", "large", "x-large"] as const;
const typography = {
  "x-small": "label-large",
  small: "label-large",
  medium: "title-medium",
  large: "headline-small",
  "x-large": "headline-large",
} as const;

const root = (family: Family, state: string): string =>
  `[data-ui-m3e="${family}"]:where(${state})`;

const rule = (selector: string, declarations: Declarations): string =>
  `${selector} {\n${Object.entries(declarations)
    .map(([property, value]) => `  --ui-m3e-button-${property}: ${value};`)
    .join("\n")}\n}`;

const sizeRules = (family: Family): readonly string[] =>
  sizes.flatMap((size) => {
    const name = family === "button" ? `button-${size}` : `${size}-icon-button`;
    const token = (key: string) => valueFor(name, key);
    const sizeSelector = `[data-size="${size}"]`;
    const sizing = {
      "face-height": token("container-height"),
      "icon-size": token("icon-size"),
      "outline-width": token("outlined-outline-width"),
      "pressed-shape": token("pressed-container-shape"),
      "rest-shape": token("container-shape-round"),
      "selected-shape": token(
        `selected-container-shape-${family === "button" ? "square" : "round"}`
      ),
    };
    const squareShapes = {
      "rest-shape": token("container-shape-square"),
      "selected-shape": token(
        `selected-container-shape-${family === "button" ? "round" : "square"}`
      ),
    };
    const squareRule = rule(
      root(family, `${sizeSelector}[data-shape="square"]`),
      squareShapes
    );
    if (family === "button") {
      const type = `--md-sys-typescale-${typography[size]}`;
      return [
        rule(root(family, sizeSelector), {
          ...sizing,
          "face-gap": token("icon-label-space"),
          font: `var(--md-button-label-text-font, var(${type}))`,
          tracking: `var(--md-button-label-text-tracking, var(${type}-tracking))`,
          "leading-space": token("leading-space"),
          "trailing-space": token("trailing-space"),
        }),
        squareRule,
      ];
    }

    const uniform = size === "large" ? "uniform" : "default";
    return [
      rule(root(family, sizeSelector), {
        ...sizing,
        "leading-space": token(`${uniform}-leading-space`),
        "trailing-space": token(`${uniform}-trailing-space`),
      }),
      squareRule,
      ...["narrow", "wide"].map((width) =>
        rule(root(family, `${sizeSelector}[data-width="${width}"]`), {
          "leading-space": token(`${width}-leading-space`),
          "trailing-space": token(`${width}-trailing-space`),
        })
      ),
    ];
  });

const alpha = (color: string, opacity: string): string =>
  `color-mix(in srgb, ${color} calc(${opacity} * 100%), transparent)`;

const palettes = {
  button: {
    elevated: "elevated-button",
    filled: "filled-button",
    tonal: "tonal-button",
    outlined: "outlined-button",
    text: "text-button",
  },
  "icon-button": {
    standard: "standard-icon-button",
    filled: "filled-icon-button",
    tonal: "filled-tonal-icon-button",
    outlined: "outlined-icon-button",
  },
} as const;

interface Palette {
  readonly filled: boolean;
  readonly icon: boolean;
  readonly idle: (key: string) => string;
  readonly outlined: boolean;
  readonly selector: (state?: string) => string;
  readonly token: (key: string) => string;
  readonly variant: string;
}

const disabled = ':is(:disabled, [aria-disabled="true"])';
const enabled = `:not(${disabled})`;
const selectedState = "[data-pressed]";
const unselectedState = '[data-toggle="true"]:not([data-pressed])';

const contentKey = (icon: boolean, variant: string): string => {
  if (icon) {
    return "color";
  }
  return variant === "text" ? "label-color" : "label-text-color";
};

const basePaletteRules = ({
  filled,
  icon,
  idle,
  outlined,
  selector,
  variant,
}: Palette): readonly string[] => {
  const label = contentKey(icon, variant);
  const idleDeclarations: Record<string, string> = { content: idle(label) };
  const disabledDeclarations: Record<string, string> = {
    content: alpha(
      idle(`disabled-${label}`),
      idle(
        icon
          ? "disabled-opacity"
          : `disabled-${label.replace(/-color$/u, "-opacity")}`
      )
    ),
  };
  if (filled) {
    idleDeclarations.fill = idle("container-color");
    disabledDeclarations.fill = alpha(
      idle("disabled-container-color"),
      idle("disabled-container-opacity")
    );
  }
  if (filled && !icon) {
    idleDeclarations.elevation = idle("container-elevation");
    disabledDeclarations.elevation = idle("disabled-container-elevation");
  }
  if (outlined) {
    idleDeclarations.stroke = idle("outline-color");
    idleDeclarations["stroke-width"] = "var(--ui-m3e-button-outline-width)";
    disabledDeclarations.stroke = icon
      ? idle("disabled-outline-color")
      : alpha(
          idle("disabled-outline-color"),
          idle("disabled-container-opacity")
        );
  }
  return [
    rule(selector(), idleDeclarations),
    rule(selector(disabled), disabledDeclarations),
  ];
};

const elevationRules = ({
  filled,
  icon,
  idle,
  selector,
  variant,
}: Palette): readonly string[] => {
  if (!filled || icon) {
    return [];
  }
  const hover = rule(selector(`:hover${enabled}`), {
    elevation: idle(
      variant === "tonal"
        ? "hover-container-elevation"
        : "hovered-container-elevation"
    ),
  });
  return [
    `@media (any-hover: hover) {\n${hover}\n}`,
    rule(
      selector(
        `:is([data-ui-m3e-pressed], :active:not([data-ui-m3e-press-motion]))${enabled}`
      ),
      {
        elevation: idle("pressed-container-elevation"),
      }
    ),
  ];
};

const toggleLabel = (icon: boolean, variant: string, state: string): string => {
  if (icon) {
    return `${state}-color`;
  }
  return variant === "filled" || variant === "elevated"
    ? `label-text-${state}-color`
    : `${state}-label-text-color`;
};

const togglePaletteRules = ({
  filled,
  icon,
  outlined,
  selector,
  token,
  variant,
}: Palette): readonly string[] => {
  if (variant === "text") {
    return [];
  }
  const on: Record<string, string> = {
    content: token(toggleLabel(icon, variant, "selected")),
  };
  const off: Record<string, string> = {
    content: token(toggleLabel(icon, variant, "unselected")),
  };
  if (filled || outlined) {
    on.fill = token("selected-container-color");
  }
  if (filled) {
    off.fill = token("unselected-container-color");
  }
  if (outlined) {
    on["stroke-width"] = "0px";
  }

  const rules = [
    rule(selector(unselectedState + enabled), off),
    rule(selector(selectedState + enabled), on),
  ];
  if (outlined) {
    rules.push(
      rule(selector(selectedState + disabled), {
        fill: alpha(
          token("selected-disabled-container-color"),
          token(
            icon
              ? "selected-disabled-container-opacity"
              : "disabled-container-opacity"
          )
        ),
        "stroke-width": "0px",
      })
    );
  }
  if (variant === "tonal" && !icon) {
    rules.push(
      rule(selector(`[data-toggle="true"]${disabled}`), {
        content: alpha(
          token("disabled-label-text-color"),
          token("disabled-label-text-opacity")
        ),
        fill: alpha(
          token("disabled-container-color"),
          token("disabled-container-opacity")
        ),
      })
    );
  }
  return rules;
};

const paletteRules = (family: Family): readonly string[] =>
  Object.entries(palettes[family]).flatMap(([variant, component]) => {
    const icon = family === "icon-button";
    const outlined = variant === "outlined";
    const idleComponent =
      !icon && variant === "tonal" ? "filled-tonal-button" : component;
    const palette: Palette = {
      filled: !outlined && variant !== "text" && variant !== "standard",
      icon,
      idle: (key) => valueFor(idleComponent, key),
      outlined,
      selector: (state = "") =>
        root(family, `[data-variant="${variant}"]${state}`),
      token: (key) => valueFor(component, key),
      variant,
    };
    return [
      ...basePaletteRules(palette),
      ...elevationRules(palette),
      ...togglePaletteRules(palette),
    ];
  });

const focusRule = (family: Family): string =>
  rule(`[data-ui-m3e="${family}"]`, {
    "focus-color": `var(--md-${family}-focus-indicator-color, var(--md-sys-color-secondary, Highlight))`,
    "focus-gap": `var(--md-${family}-focus-indicator-outline-offset, 2px)`,
    "focus-thickness": `var(--md-${family}-focus-indicator-thickness, 3px)`,
  });

const header = (family: Family): string =>
  [
    "/* Generated by tools/intake/generate-buttons-css.ts. Do not edit by hand.",
    `   Material Reference androidx ${pinnedCommit}, token aggregate ${
      aggregateSha256
    }.`,
    ...(family === "button"
      ? [
          "   Typography mapping: Button.kt (sha256 9095ad12e5b26a20bf0cdc53ba01f54b7c8ca41ba4ece933d578ef28a2d97240).",
          "   Selection mapping: ToggleButton.kt (sha256 5e3d8be31f29ce552f5aec7d03fe0917815c43a6adeea95016873287bf074c08).",
        ]
      : [
          "   Uniform width mapping: IconButtonDefaults.kt (sha256 20c97c9a25ddb071d30e5d1d877c4b14c3896fcc9c7e56d7a48b22a668babc30).",
        ]),
    `   Web focus geometry: https://m3.material.io/components/${family}s/specs (2026-12-04).`,
    "   Sources live under compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3. */",
  ].join("\n");

for (const family of ["button", "icon-button"] as const) {
  const file = new URL(
    `packages/core/css/components/${family}.generated.css`,
    repository
  );
  const contents = `${[
    header(family),
    focusRule(family),
    ...sizeRules(family),
    ...paletteRules(family),
  ].join("\n\n")}\n`;
  if (process.argv.includes("--check")) {
    if (readFileSync(file, "utf-8") !== contents) {
      console.error(
        `${family} CSS differs from the pinned Material Reference.`
      );
      process.exitCode = 1;
    }
  } else {
    writeFileSync(file, contents);
  }
}
