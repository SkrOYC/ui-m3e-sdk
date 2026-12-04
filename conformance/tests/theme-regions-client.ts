import { applyRegionSettings } from "@ui-m3e-sdk/core/settings";
import type { RegionSettingsInput } from "@ui-m3e-sdk/core/settings";
import { applyTheme } from "@ui-m3e-sdk/core/theme";
import type { ApplyThemeOptions, Theme } from "@ui-m3e-sdk/core/theme";

const region = (id: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`#${id}`);
  if (element === null) {
    throw new Error(`Missing Theme region ${id}.`);
  }
  return element;
};

export const activateThemeRegions = (
  settings: Readonly<Record<string, RegionSettingsInput>>,
  runtimeThemes: Readonly<
    Record<string, { theme: Theme; options?: ApplyThemeOptions }>
  >
): void => {
  for (const [id, override] of Object.entries(settings)) {
    applyRegionSettings(region(id), { override });
  }
  for (const [id, { theme, options }] of Object.entries(runtimeThemes)) {
    applyTheme(region(id), theme, options);
  }
};
