import { describe, expect, it } from "vitest";

import { scaffold } from "./index";

describe("@ui-m3e-sdk/testing", () => {
  it("exposes the scaffold export through the public entry", () => {
    expect(scaffold).toBeTruthy();
  });
});
