import { readFile } from "node:fs/promises";

import { PNG } from "pngjs";

export const assertMatchesPicture = async (
  actual: Buffer,
  baseline: URL | string
): Promise<void> => {
  let expected: Buffer;
  try {
    expected = await readFile(baseline);
  } catch (error: unknown) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new Error(`Missing picture baseline ${baseline}`, { cause: error });
    }
    throw error;
  }

  const previous = PNG.sync.read(expected);
  const current = PNG.sync.read(actual);
  if (previous.width !== current.width || previous.height !== current.height) {
    throw new Error(
      `Picture size differs from ${baseline}: ${current.width}×${current.height}, expected ${previous.width}×${previous.height}.`
    );
  }

  let changed = 0;
  let firstChanged = -1;
  for (let offset = 0; offset < previous.data.length; offset += 4) {
    if (
      previous.data.readUInt32BE(offset) !== current.data.readUInt32BE(offset)
    ) {
      if (firstChanged === -1) {
        firstChanged = offset / 4;
      }
      changed += 1;
    }
  }
  if (changed !== 0) {
    const x = firstChanged % current.width;
    const y = Math.floor(firstChanged / current.width);
    throw new Error(
      `${changed} changed RGBA pixels versus ${baseline}; first changed pixel at (${x}, ${y}).`
    );
  }
};
