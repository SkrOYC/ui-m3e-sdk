export const frameworks = ["svelte", "react", "web"] as const;
export type Framework = (typeof frameworks)[number];
export const fixtureLabel = "Explore";
export const agentLabel = "Notifications";
export const agentConfirmation = "Enable notifications";
