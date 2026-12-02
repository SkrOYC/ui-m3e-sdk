import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";

import { packAndVerify } from "./archive.ts";
import { verifyConsumers } from "./consumer.ts";
import { run } from "./shared.ts";

const repo = realpathSync(fileURLToPath(new URL("../../", import.meta.url)));
const cache =
  process.env.VERIFY_PACKAGES_CACHE_DIR ??
  nodePath.join(
    process.env.XDG_CACHE_HOME ?? nodePath.join(homedir(), ".cache"),
    "ui-m3e-sdk"
  );
assert.ok(
  nodePath.isAbsolute(cache),
  "The package verification cache must be an absolute path"
);
mkdirSync(cache, { recursive: true });
const cachePath = realpathSync(cache);
const fromRepo = nodePath.relative(repo, cachePath);
assert.ok(
  fromRepo === ".." ||
    fromRepo.startsWith(`..${nodePath.sep}`) ||
    nodePath.isAbsolute(fromRepo),
  "The package verification cache must be outside the checkout"
);

const scratch = mkdtempSync(nodePath.join(cachePath, "verify-packages-"));
try {
  const temp = nodePath.join(scratch, "tmp");
  mkdirSync(temp);
  process.env.TMPDIR = temp;
  process.env.TMP = temp;
  process.env.TEMP = temp;
  run("pnpm", ["build"], repo);
  await verifyConsumers(scratch, packAndVerify(repo, scratch));
} finally {
  rmSync(scratch, { force: true, recursive: true });
}
