import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import * as exportedDescriptions from "../../packages/core/dist/descriptions/index.js";
import { writeSymbolAssets } from "../../packages/symbols/dist/index.js";
import { readReferenceRegistries } from "../intake/supplement.ts";
import {
  componentTitle,
  renderReference,
  renderStatusTable,
  text,
} from "./reference.ts";

const root = path.resolve(import.meta.dirname, "../..");
const descriptions = Object.values(exportedDescriptions)
  .filter((value) => typeof value === "object" && "cases" in value)
  .toSorted((first, second) => first.name.localeCompare(second.name, "en"));

const publishablePackages = [
  "core",
  "react",
  "svelte",
  "symbols",
  "testing",
  "web",
];

const writeIfChanged = async (file: string, content: string): Promise<void> => {
  try {
    if ((await readFile(file, "utf-8")) === content) {
      return;
    }
  } catch (error: unknown) {
    if (!(
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    )) {
      throw error;
    }
  }
  await writeFile(file, content);
};

const writePages = async (
  directory: string,
  pages: ReadonlyMap<string, string>
): Promise<void> => {
  await mkdir(directory, { recursive: true });
  await Promise.all(
    [...pages].map(async ([name, content]) => {
      await writeIfChanged(path.join(directory, name), content);
    })
  );
  const existing = await readdir(directory, { withFileTypes: true });
  await Promise.all(
    existing
      .filter((entry) => entry.isFile() && !pages.has(entry.name))
      .map(async (entry) => {
        await rm(path.join(directory, entry.name));
      })
  );
};

const writePackageDocumentation = async (): Promise<void> => {
  const pages = new Map(
    descriptions.map((description) => [
      `${description.name}.md`,
      `# ${componentTitle(description)}\n\n${renderReference(description)}\n`,
    ])
  );
  const links = descriptions
    .map(
      (description) =>
        `- [${componentTitle(description)}](components/${description.name}.md)`
    )
    .join("\n");
  await Promise.all(
    publishablePackages.map(async (name) => {
      const directory = path.join(root, "packages", name, "dist/docs");
      await writePages(path.join(directory, "components"), pages);
      await writeIfChanged(
        path.join(directory, "llms.txt"),
        `# @ui-m3e-sdk/${name}\n\n> First Tier component descriptions for this package release.\n\n## Components\n\n${links}\n`
      );
    })
  );
};

const frontmatter = (title: string): string =>
  `---\ntitle: ${JSON.stringify(title)}\n---\n\n`;

const writeSiteDocumentation = async (): Promise<void> => {
  const examples = [
    { name: "React", extension: "tsx", hydrate: " client:load" },
    { name: "Svelte", extension: "svelte", hydrate: " client:load" },
    { name: "Web", extension: "astro", hydrate: "" },
  ];
  const components = new Map(
    descriptions.map((description) => {
      const imports = examples.map(({ name, extension }) => {
        const binding =
          name === "React" ? "{ Example as ReactExample }" : `${name}Example`;
        const file = `../../../../examples/${description.name}/${name.toLowerCase()}.${extension}`;
        return `import ${binding} from "${file}";\nimport ${name}Code from "${file}?raw";`;
      });
      const specimens = examples.map(
        ({ name, extension, hydrate }) =>
          `<Specimen framework="${name}" lang="${extension}" code={${name}Code}><${name}Example${hydrate} /></Specimen>`
      );
      return [
        `${description.name}.mdx`,
        [
          frontmatter(componentTitle(description)).trimEnd(),
          "",
          'import Specimen from "../../../../components/specimen.astro";',
          'import Specimens from "../../../../components/specimens.astro";',
          ...imports,
          "",
          "## Live examples",
          "",
          "<Specimens>",
          ...specimens,
          "</Specimens>",
          "",
          renderReference(description),
          "",
        ].join("\n"),
      ];
    })
  );
  const { deviations } = await readReferenceRegistries(
    path.join(root, "reference")
  );
  const deviationList =
    deviations.length === 0
      ? "The reference registry records no Deviations."
      : deviations
          .map((deviation) =>
            [
              `## ${text(deviation.name)}`,
              `ID: ${text(deviation.id)} · Status: ${deviation.status}`,
              text(deviation.reason),
            ].join("\n\n")
          )
          .join("\n\n");
  const pages = new Map([
    [
      "status.md",
      `${frontmatter("Status Table")}${renderStatusTable(descriptions)}\n`,
    ],
    ["deviations.md", `${frontmatter("Deviations")}${deviationList}\n`],
  ]);
  const directory = path.join(root, "site/src/content/docs/reference");
  await writePages(directory, pages);
  await writePages(path.join(directory, "components"), components);
  await writeSymbolAssets({
    root: path.join(root, "site/src/examples"),
    outDir: path.join(root, "site/src/generated"),
    manual: ["home", "search"],
  });
};

await (process.argv.includes("--site")
  ? writeSiteDocumentation()
  : writePackageDocumentation());
