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

const scenarios = [
  "default",
  "medium",
  "modal",
  "standard",
  "paired",
  "four",
  "five",
  "six",
] as const;
export type NavigationScenario = (typeof scenarios)[number];

export const scenarioFor = (value: string | null): NavigationScenario =>
  scenarios.find((name) => name === value) ?? "default";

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

export const drawerId = "destination-drawer";
export const drawerLabel = "Destinations";
export const expandedLabel = "All destinations";
export const closeLabel = "Close destinations";
export const openLabel = "Open destinations";

const bars = { four: 4, five: 5, six: 6 };
const barDestinations: readonly NavigationDestination[] = [
  {
    icon: "home",
    label: "Hub",
    value: "home",
    badge: "",
    badgeLabel: "New activity",
  },
  { icon: "search", label: "Find", value: "search" },
  { icon: "bookmark", label: "List", value: "saved" },
  { icon: "star", label: "Top", value: "stars" },
  { icon: "settings", label: "Edit", value: "setup" },
  { icon: "mail", label: "Mail", value: "mail" },
];

const pairedDestinations: readonly NavigationDestination[] = [
  { icon: "home", label: "Home", value: "home" },
  {
    icon: "search",
    label: "Recent finds",
    value: "search",
    badge: "",
    badgeLabel: "New results",
  },
  ...destinations.slice(2),
];

export const fixtureOptions = (scenario: NavigationScenario) => {
  const tall = scenario === "four" || scenario === "five" || scenario === "six";
  const items = tall
    ? barDestinations.slice(0, bars[scenario])
    : detailedDestinations;
  const railItems = scenario === "paired" ? pairedDestinations : items;
  const layout = scenario === "paired" ? ("rail" as const) : undefined;
  return {
    barHeight: tall ? ("tall" as const) : undefined,
    railAlignment: scenario === "paired" ? ("center" as const) : undefined,
    destinations: scenario === "default" ? destinations : railItems,
    indicatorWidth: scenario === "modal" ? ("full" as const) : undefined,
    layout: scenario === "modal" ? ("expanded-rail" as const) : layout,
    mediumForm:
      tall || scenario === "medium" ? ("horizontal-bar" as const) : undefined,
    railWidth:
      scenario === "standard" || scenario === "paired"
        ? ("narrow" as const)
        : undefined,
    secondaryLabel: scenario === "default" ? undefined : "More destinations",
  };
};
