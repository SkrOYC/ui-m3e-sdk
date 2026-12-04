/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { NavigationDestination } from "../../../packages/core/src/behaviors/navigation/navigation.js";

export const destinations: readonly NavigationDestination[] = [
  { icon: "home", label: "Home", value: "home" },
  { icon: "search", label: "Search", value: "search" },
  { icon: "bookmark", label: "Saved", value: "saved" },
];

export const navigationLabel = "Primary destinations";
export const confirmation = "Change the current destination";

export type NavigationScenario = "default" | "medium" | "modal" | "standard";

export const scenarioFor = (value: string | null): NavigationScenario =>
  value === "standard" || value === "medium" || value === "modal"
    ? value
    : "default";

const detailedDestinations: readonly NavigationDestination[] = [
  { activeIcon: "house", icon: "home", label: "Home", value: "home" },
  {
    badge: "3",
    badgeLabel: "3 new results",
    icon: "search",
    label: "Search",
    value: "search",
  },
  ...destinations.slice(2),
  { icon: "star", label: "Favorites", secondary: true, value: "favorites" },
  { icon: "settings", label: "Settings", secondary: true, value: "settings" },
];

export const closeLabel = "Close destinations";
export const openLabel = "Open destinations";

export const fixtureOptions = (scenario: NavigationScenario) => ({
  destinations: scenario === "default" ? destinations : detailedDestinations,
  indicatorWidth: scenario === "modal" ? ("full" as const) : undefined,
  layout: scenario === "modal" ? ("expanded-rail" as const) : undefined,
  mediumForm: scenario === "medium" ? ("horizontal-bar" as const) : undefined,
  railWidth: scenario === "standard" ? ("narrow" as const) : undefined,
  secondaryLabel: scenario === "default" ? undefined : "More destinations",
});
