import { createAgent } from "@ui-sdk/core/agent";
import foundationPackage from "@ui-sdk/core/package.json" with { type: "json" };

import {
  registerFoundationCopy as registerDevelopmentFoundationCopy,
  registerLibraryCoreCopy,
  reportFoundationVersion,
} from "./development-reporting.js";

export { reportDiagnostic } from "./development-reporting.js";

const libraryCoreCopy = Object.freeze({
  packageName: "@ui-m3e-sdk/core",
});
let initialized = false;

export const initializeDiagnostics = (): boolean => {
  if (initialized) {
    return false;
  }

  initialized = true;
  registerLibraryCoreCopy(libraryCoreCopy, "@ui-m3e-sdk/core");
  registerDevelopmentFoundationCopy(createAgent, "@ui-m3e-sdk/core");
  reportFoundationVersion(foundationPackage.version);

  return true;
};

export const registerFoundationCopy = (
  copy: object,
  source?: string
): boolean => registerDevelopmentFoundationCopy(copy, source);
