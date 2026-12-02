import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const scope = "@ui-m3e-sdk";

export const packageNames = [
  "core",
  "react",
  "svelte",
  "symbols",
  "testing",
  "web",
] as const;

export const adapters = ["react", "svelte", "web"] as const;

export const families = [
  "button",
  "card",
  "dialog",
  "icon-button",
  "loading-indicator",
  "menu",
  "navigation",
  "switch",
  "text-field",
] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const object = (value: unknown): Record<string, unknown> => {
  assert.ok(isObject(value), "Expected an object");
  return value;
};

export const parseObject = (text: string): Record<string, unknown> =>
  object(JSON.parse(text));

export const readText = (path: string | URL): string =>
  readFileSync(path, "utf-8");

export const run = (
  command: string,
  args: string[],
  cwd: string,
  options: { capture?: boolean; env?: NodeJS.ProcessEnv } = {}
): string =>
  execFileSync(command, args, {
    cwd,
    encoding: "utf-8",
    env: { ...process.env, ...options.env },
    maxBuffer: 16 * 1024 * 1024,
    stdio: options.capture === true ? ["ignore", "pipe", "inherit"] : "inherit",
  });
