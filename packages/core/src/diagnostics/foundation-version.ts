interface SemanticVersion {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (number | string)[];
}

interface CaretRange {
  readonly base: SemanticVersion;
  readonly upper: SemanticVersion;
}

export const compatibleFoundationRange = "^0.1.0-beta.17" as const;

const semanticVersionPattern =
  /^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<prerelease>[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
const numericIdentifierPattern = /^\d+$/u;

const numericValue = (identifier: string): number | null => {
  const value = Number(identifier);

  return Number.isSafeInteger(value) ? value : null;
};

const parsePrereleaseIdentifier = (
  identifier: string
): number | string | null => {
  if (!numericIdentifierPattern.test(identifier)) {
    return identifier;
  }

  if (identifier.length > 1 && identifier.startsWith("0")) {
    return null;
  }

  return numericValue(identifier);
};

const parseSemanticVersion = (version: string): SemanticVersion | null => {
  const match = semanticVersionPattern.exec(version);

  if (match === null) {
    return null;
  }

  const { major, minor, patch, prerelease } = match.groups ?? {};

  if (major === undefined || minor === undefined || patch === undefined) {
    return null;
  }

  const majorValue = numericValue(major);
  const minorValue = numericValue(minor);
  const patchValue = numericValue(patch);

  if (majorValue === null || minorValue === null || patchValue === null) {
    return null;
  }

  const prereleaseIdentifiers: (number | string)[] = [];

  if (prerelease !== undefined) {
    for (const identifier of prerelease.split(".")) {
      const parsedIdentifier = parsePrereleaseIdentifier(identifier);

      if (parsedIdentifier === null) {
        return null;
      }

      prereleaseIdentifiers.push(parsedIdentifier);
    }
  }

  return {
    major: majorValue,
    minor: minorValue,
    patch: patchValue,
    prerelease: prereleaseIdentifiers,
  };
};

const compareNumbers = (left: number, right: number): number => {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
};

const comparePrereleaseIdentifiers = (
  left: number | string,
  right: number | string
): number => {
  if (left === right) {
    return 0;
  }

  if (typeof left === "number" && typeof right === "number") {
    return compareNumbers(left, right);
  }

  if (typeof left === "number") {
    return -1;
  }

  if (typeof right === "number") {
    return 1;
  }

  return left < right ? -1 : 1;
};

const compareSemanticVersions = (
  left: SemanticVersion,
  right: SemanticVersion
): number => {
  const major = compareNumbers(left.major, right.major);

  if (major !== 0) {
    return major;
  }

  const minor = compareNumbers(left.minor, right.minor);

  if (minor !== 0) {
    return minor;
  }

  const patch = compareNumbers(left.patch, right.patch);

  if (patch !== 0) {
    return patch;
  }

  if (left.prerelease.length === 0 && right.prerelease.length === 0) {
    return 0;
  }

  if (left.prerelease.length === 0) {
    return 1;
  }

  if (right.prerelease.length === 0) {
    return -1;
  }

  const sharedLength = Math.min(
    left.prerelease.length,
    right.prerelease.length
  );

  for (let index = 0; index < sharedLength; index += 1) {
    const leftIdentifier = left.prerelease[index];
    const rightIdentifier = right.prerelease[index];

    if (leftIdentifier === undefined || rightIdentifier === undefined) {
      continue;
    }

    const comparison = comparePrereleaseIdentifiers(
      leftIdentifier,
      rightIdentifier
    );

    if (comparison !== 0) {
      return comparison;
    }
  }

  return compareNumbers(left.prerelease.length, right.prerelease.length);
};

const caretUpperBound = (base: SemanticVersion): SemanticVersion => {
  if (base.major > 0) {
    return { major: base.major + 1, minor: 0, patch: 0, prerelease: [0] };
  }

  if (base.minor > 0) {
    return { major: 0, minor: base.minor + 1, patch: 0, prerelease: [0] };
  }

  return { major: 0, minor: 0, patch: base.patch + 1, prerelease: [0] };
};

const parseCaretRange = (range: string): CaretRange | null => {
  if (!range.startsWith("^")) {
    return null;
  }

  const base = parseSemanticVersion(range.slice(1));

  if (base === null) {
    return null;
  }

  return { base, upper: caretUpperBound(base) };
};

const sameReleaseTuple = (
  left: SemanticVersion,
  right: SemanticVersion
): boolean =>
  left.major === right.major &&
  left.minor === right.minor &&
  left.patch === right.patch;

const satisfiesCaretRange = (version: string, range: string): boolean => {
  const parsedVersion = parseSemanticVersion(version);
  const parsedRange = parseCaretRange(range);

  if (parsedVersion === null || parsedRange === null) {
    return false;
  }

  if (compareSemanticVersions(parsedVersion, parsedRange.base) < 0) {
    return false;
  }

  if (compareSemanticVersions(parsedVersion, parsedRange.upper) >= 0) {
    return false;
  }

  if (parsedVersion.prerelease.length === 0) {
    return true;
  }

  return (
    parsedRange.base.prerelease.length > 0 &&
    sameReleaseTuple(parsedVersion, parsedRange.base)
  );
};

export const isCompatibleFoundationVersion = (version: string): boolean =>
  satisfiesCaretRange(version, compatibleFoundationRange);
