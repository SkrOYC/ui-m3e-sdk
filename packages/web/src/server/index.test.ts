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

const enabled = renderButton({ attributes: { tabindex: "-1", "aria-disabled": "false" }, label: ["Save"] });
assert.ok(enabled.includes('tabindex="-1"'));
assert.ok(enabled.includes('aria-disabled="false"'));
for (const disabled of [undefined, false]) {
  for (const markup of [
    renderButton({ attributes: { disabled: "", tabindex: "-1" }, disabled, label: ["Save"], type: "submit" }),
    renderIconButton({ attributes: { disabled: "", tabindex: "-1" }, disabled, icon: ["+"], toggle: true }),
  ]) {
    assert.doesNotMatch(markup, /<ui-(?:button|toggle)[^>]* disabled=/);
    assert.doesNotMatch(markup, /<button[^>]* disabled=/);
    assert.match(markup, /<button[^>]* tabindex="-1"/);
  }
}
assert.match(renderButton({ attributes: { disabled: "", type: "reset" }, label: ["Save"], type: "submit" }), /<button[^>]* type="submit"/);
const disabled = renderButton({ attributes: { "aria-disabled": "false" }, disabled: true, label: ["Save"] });
assert.match(disabled, /<button[^>]* disabled=""/);
assert.ok(!disabled.includes("aria-disabled="));
const focusable = renderIconButton({ attributes: { disabled: "", "aria-disabled": "false", type: "submit" }, disabled: true, focusableWhenDisabled: true, icon: ["+"], type: "submit" });
assert.ok(focusable.includes('aria-disabled="true"'));
assert.ok(focusable.includes('type="button"'));
assert.doesNotMatch(focusable, /<button[^>]* disabled=/);
for (const node of [
  buttonMarkup({ disabled: true, focusableWhenDisabled: true, label: ["Save"], type: "submit" }),
  iconButtonMarkup({ disabled: true, focusableWhenDisabled: true, icon: ["+"], toggle: true }),
]) {
  const markup = renderMarkup(node);
  assert.match(markup, /^<ui-m3e-[^>]* disabled="" focusable-when-disabled=""/);
  assert.equal(renderAheadOfTime([node]), markup);
}
assert.throws(() => renderButton({ attributes: { onClick: "alert(1)" }, label: ["Save"] }), TypeError);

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

const fallbackScript = `
import assert from "node:assert/strict";
import { renderButton, renderCard, renderLoadingIndicator, renderNavigation } from "@ui-m3e-sdk/web/server";

const reports = [];
console.warn = (...args) => reports.push(args);
const development = process.execArgv.includes("--conditions=development");
const rejected = { toString() { throw new Error("Unexpected conversion"); } };
for (const [component, render, props, options] of [
  ["button", renderButton, { label: ["Save"], type: "submit" }, ["variant", "toggle"]],
  ["card", renderCard, { children: ["Summary"] }, ["variant", "clickable"]],
  ["card", renderCard, { children: ["Details"], href: "/details" }, ["variant", "clickable"]],
  ["loading-indicator", renderLoadingIndicator, { label: "Progress" }, ["contained"]],
  ["navigation", renderNavigation, { destinations: [], label: "Links" }, ["layout", "barHeight", "indicatorWidth", "mediumForm", "railAlignment", "railWidth"]],
]) {
  const expected = render(props);
  for (const name of options) {
    assert.equal(render({ ...props, [name]: undefined }), expected);
    assert.deepEqual(reports, []);
    for (const value of ["rejected-option", 42, null, rejected]) {
      assert.equal(render({ ...props, [name]: value }), expected);
      assert.equal(reports.length, development ? 1 : 0);
      if (development) {
        const args = reports.pop();
        assert.equal(args.length, 1);
        assert.ok(args[0].endsWith("Details: component: " + component + ", option: " + name));
        assert.ok(!args[0].includes("rejected-option"));
      }
    }
  }
}
`;

describe("built Web server entry", () => {
  it.each(["development", "production"])("uses safe defaults in %s", (mode) => {
    expect(
      execFileSync(
        process.execPath,
        [
          `--conditions=${mode}`,
          "--input-type=module",
          "--eval",
          fallbackScript,
        ],
        { cwd: webPackage, encoding: "utf-8" }
      )
    ).toBe("");
  });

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
