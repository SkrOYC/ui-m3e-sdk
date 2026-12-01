import type {
  ParsedObject,
  ParsedTokenFile,
  PropertyDeclaration,
} from "./kotlin-token-parser.ts";

export interface TokenCorpus {
  readonly declarations: readonly PropertyDeclaration[];
  readonly files: readonly ParsedTokenFile[];
  readonly objects: ReadonlyMap<string, ParsedObject>;
  readonly properties: ReadonlyMap<
    string,
    ReadonlyMap<string, PropertyDeclaration>
  >;
  readonly topLevel: ReadonlyMap<
    string,
    ReadonlyMap<string, PropertyDeclaration>
  >;
}

export const buildTokenCorpus = (
  files: readonly ParsedTokenFile[]
): TokenCorpus => {
  const declarations: PropertyDeclaration[] = [];
  const objects = new Map<string, ParsedObject>();
  const properties = new Map<string, Map<string, PropertyDeclaration>>();
  const topLevel = new Map<string, Map<string, PropertyDeclaration>>();

  for (const file of files) {
    for (const object of file.objects) {
      if (objects.has(object.name)) {
        throw new Error(`duplicate token object ${object.name}`);
      }

      objects.set(object.name, object);
      properties.set(object.name, new Map());
    }

    topLevel.set(file.path, new Map());

    for (const declaration of file.declarations) {
      declarations.push(declaration);

      if (declaration.objectName === null) {
        const fileDeclarations = topLevel.get(file.path);

        if (fileDeclarations === undefined) {
          throw new Error(`missing top-level scope for ${file.path}`);
        }

        if (fileDeclarations.has(declaration.property)) {
          throw new Error(
            `duplicate top-level declaration ${declaration.property} in ${file.path}`
          );
        }

        fileDeclarations.set(declaration.property, declaration);
        continue;
      }

      const objectDeclarations = properties.get(declaration.objectName);

      if (objectDeclarations === undefined) {
        throw new Error(
          `declaration ${declaration.property} references missing object ${declaration.objectName}`
        );
      }

      if (objectDeclarations.has(declaration.property)) {
        throw new Error(
          `duplicate declaration ${declaration.objectName}.${declaration.property}`
        );
      }

      objectDeclarations.set(declaration.property, declaration);
    }
  }

  return { declarations, files, objects, properties, topLevel };
};

export const requireObjectProperty = (
  corpus: TokenCorpus,
  objectName: string,
  property: string
): PropertyDeclaration => {
  const declaration = corpus.properties.get(objectName)?.get(property);

  if (declaration === undefined) {
    throw new Error(
      `missing required token declaration ${objectName}.${property}`
    );
  }

  return declaration;
};
