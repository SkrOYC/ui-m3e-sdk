import { describe, expect, it } from "vitest";

import { assembleBlindedPrompts, variantForArm } from "./blinding.ts";
import type { ProseVariant } from "./blinding.ts";
import type { TaskFixture } from "./fixture.ts";

const fixture: TaskFixture = {
  acceptanceCriteria: ["Use public entrypoints.", "Check keyboard behavior."],
  category: "theming",
  id: "sample-theming",
  prompt: "Theme the header region and expose initial server markup.",
  proseFiles: ["CLAUDE.md", "skills/SKILL.md"],
  provenance: "internal-provenance-7f3a",
  title: "Theme a header region",
};

const baseline: ProseVariant = {
  documents: {
    "CLAUDE.md": "Use generated custom properties.",
    "skills/SKILL.md": "Read the component description first.",
  },
  name: "baseline",
};

const candidate: ProseVariant = {
  documents: {
    "CLAUDE.md":
      "Use public entrypoints and generated custom properties for every region.",
    "skills/SKILL.md":
      "Read the component description before composing its public parts.",
  },
  name: "candidate",
};

describe("blinded prompt assembly", () => {
  it("is deterministic and independent of variant input order", () => {
    const first = assembleBlindedPrompts(fixture, [baseline, candidate]);
    const second = assembleBlindedPrompts(fixture, [candidate, baseline]);
    const third = assembleBlindedPrompts(fixture, [baseline, candidate]);
    const armIds = first.arms.map((arm) => arm.armId);

    expect(first).toStrictEqual(second);
    expect(first).toStrictEqual(third);
    expect(armIds).toHaveLength(2);
    expect(new Set(armIds).size).toBe(2);
    expect(
      first.arms.map((arm) => ({
        armId: /^arm-[\da-f]{16}$/u.test(arm.armId),
        digest: /^[\da-f]{64}$/u.test(arm.promptSha256),
      }))
    ).toStrictEqual([
      { armId: true, digest: true },
      { armId: true, digest: true },
    ]);
  });

  it("keeps variant names and provenance out of prompts while storing a reversible key", () => {
    const assembled = assembleBlindedPrompts(fixture, [baseline, candidate]);
    const serializedArms = JSON.stringify(assembled.arms);

    expect(serializedArms).not.toMatch(
      /baseline|candidate|internal-provenance-7f3a/u
    );
    expect(
      assembled.arms.map((arm) => ({
        criteria: arm.prompt.includes("## Acceptance criteria"),
        docs: arm.prompt.includes("## Repository instructions"),
        prompt: arm.prompt.includes(fixture.prompt),
        title: arm.prompt.includes(`# Task: ${fixture.title}`),
      }))
    ).toStrictEqual([
      { criteria: true, docs: true, prompt: true, title: true },
      { criteria: true, docs: true, prompt: true, title: true },
    ]);

    const candidateEntry = assembled.blindKey.entries.find(
      (entry) => entry.variant === "candidate"
    );
    const baselineEntry = assembled.blindKey.entries.find(
      (entry) => entry.variant === "baseline"
    );
    if (candidateEntry === undefined || baselineEntry === undefined) {
      throw new Error("Expected baseline and candidate blind key entries");
    }
    expect(variantForArm(assembled.blindKey, candidateEntry.armId)).toBe(
      "candidate"
    );
    expect(variantForArm(assembled.blindKey, baselineEntry.armId)).toBe(
      "baseline"
    );
    expect(() =>
      variantForArm(assembled.blindKey, "arm-0000000000000000")
    ).toThrow("Unknown arm arm-0000000000000000");
  });

  it("omits repository instructions when a variant provides no prose", () => {
    const assembled = assembleBlindedPrompts(fixture, [
      { documents: {}, name: "empty" },
    ]);

    expect(assembled.arms).toHaveLength(1);
    expect(assembled.arms[0]?.prompt).not.toContain(
      "## Repository instructions"
    );
  });

  it("rejects empty and duplicate variant sets", () => {
    expect(() => assembleBlindedPrompts(fixture, [])).toThrow(
      "At least one prose variant is required"
    );
    expect(() => assembleBlindedPrompts(fixture, [baseline, baseline])).toThrow(
      "Duplicate prose variant name baseline"
    );
  });
});
