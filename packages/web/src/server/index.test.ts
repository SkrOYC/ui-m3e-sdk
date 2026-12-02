/// <reference types="node" />

import { execFileSync } from "node:child_process";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { renderMarkup } from "./index.js";

const webPackage = fileURLToPath(new URL("../../", import.meta.url));
const smokeScript = `
import assert from "node:assert/strict";
import { componentPartAttributes, defineComponentDescription } from "@ui-m3e-sdk/core/descriptions";
import { buttonMarkup, foundationPartAttributes, iconButtonMarkup, renderAheadOfTime, renderButton, renderIconButton, renderMarkup } from "@ui-m3e-sdk/web/server";
import { button } from "@ui-sdk/core/button";

assert.equal(typeof document, "undefined");
assert.equal(typeof customElements, "undefined");
assert.equal(typeof HTMLElement, "undefined");

const action = { attributes: { name: "operation", value: '"publish"&' }, label: ["Save <Draft>"], type: "submit" };
const toggle = { attributes: { "aria-label": "Follow" }, icon: ["+"], toggle: true, defaultPressed: true };
const staticPilot = renderAheadOfTime([buttonMarkup(action), iconButtonMarkup(toggle)]);
assert.equal(staticPilot, renderButton(action) + renderIconButton(toggle));
assert.ok(staticPilot.includes('name="operation" value="&quot;publish&quot;&amp;"'));
assert.ok(staticPilot.includes("Save &lt;Draft&gt;"));
assert.ok(staticPilot.includes('aria-label="Follow"'));
assert.ok(staticPilot.includes('aria-pressed="true"'));

const description = defineComponentDescription({
  name: "example-control",
  options: [],
  attributes: [],
  rules: [],
  parts: [{ marker: "example-control", name: "root", root: true, source: "foundation-library" }],
  agent: [],
  forms: { compact: "button", medium: "button", expanded: "button" },
  status: "planned",
  cases: [{ name: "default", options: {} }],
});
const instance = button({ id: "publish", type: "submit" });
try {
  const control = {
    tag: "ui-button",
    children: [{
      tag: "button",
      attributes: {
        ...foundationPartAttributes(instance.part("root", {})),
        ...componentPartAttributes(description, "root"),
        name: "operation",
        value: '"publish"&',
      },
      children: ["Save <Draft> & Publish"],
    }],
  };
  const markup = renderMarkup(control);
  assert.equal(markup, '<ui-button><button data-slot="button" type="submit" data-ui-m3e="example-control" name="operation" value="&quot;publish&quot;&amp;">Save &lt;Draft&gt; &amp; Publish</button></ui-button>');
  assert.equal(renderAheadOfTime([control, control]), markup + markup);
} finally {
  instance.destroy();
}
`;

describe("built Web server entry", () => {
  it.each([
    {
      args: ["--input-type=module", "--eval", smokeScript],
      name: "Node",
      runtime: process.execPath,
    },
    { args: ["--eval", smokeScript], name: "Bun", runtime: "bun" },
  ])("renders Foundation markup in $name", ({ args, runtime }) => {
    expect(
      execFileSync(runtime, args, { cwd: webPackage, encoding: "utf-8" })
    ).toBe("");
  });
});

describe("light-DOM markup", () => {
  it("serializes void controls and omits undefined attributes", () => {
    expect(
      renderMarkup({
        tag: "input",
        attributes: {
          disabled: "",
          name: "title",
          placeholder: undefined,
          value: "'\r",
        },
      })
    ).toBe('<input disabled="" name="title" value="&#39;&#13;">');
  });

  it("rejects syntax that can change an element's content or structure", () => {
    expect(() => renderMarkup({ tag: 'button onclick="alert(1)"' })).toThrow(
      TypeError
    );
    expect(() =>
      renderMarkup({ tag: "button", attributes: { onClick: "alert(1)" } })
    ).toThrow(TypeError);
    expect(() =>
      renderMarkup({ tag: "ScRiPt", children: ["alert(1)"] })
    ).toThrow(TypeError);
    expect(() => renderMarkup({ tag: "input", children: ["text"] })).toThrow(
      TypeError
    );
  });
});
