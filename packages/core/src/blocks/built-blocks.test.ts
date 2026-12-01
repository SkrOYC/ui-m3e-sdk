import { execFileSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

const builtBlocksUrl = pathToFileURL(
  path.resolve("packages/core/dist/blocks/index.js")
).href;

// The built artifact must load in plain Node with no test runner, bundler
// conditions, or browser globals: consumers of the unbundled output inherit
// whatever the dist modules reference.
const smokeScript = `
const blocks = await import(${JSON.stringify(builtBlocksUrl)});
const morph = blocks.createMorph(blocks.materialShapes.Circle, blocks.materialShapes.SoftBurst);
const frames = blocks.createMorphPolygonKeyframes(morph, { frameCount: 3 });
const easing = blocks.sampleSpringLinear(blocks.motionSprings.expressive.default.spatial, { durationSeconds: 0.2 });
const checks = {
  shapes: blocks.materialShapeNames.length === 35,
  sequences: blocks.precomputedMorphSequences.length === 2,
  polygon: /^polygon\\(-?\\d+(\\.\\d+)?% -?\\d+(\\.\\d+)?%(, -?\\d+(\\.\\d+)?% -?\\d+(\\.\\d+)?%)*\\)$/.test(frames[0].polygon),
  easing: easing.css.startsWith("linear(0 0%") && easing.css.endsWith("1 100%)"),
  press: typeof blocks.bindPress === "function" && typeof blocks.createPressSpring === "function",
};
if (Object.values(checks).every(Boolean)) {
  console.log("plain-node-ok");
} else {
  console.error(JSON.stringify(checks));
  process.exit(1);
}
`;

describe("built blocks artifact", () => {
  it("loads and runs in plain Node without a bundler or browser", () => {
    const output = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", smokeScript],
      { cwd: path.resolve("."), encoding: "utf-8" }
    );

    expect(output.trim()).toBe("plain-node-ok");
  });
});
