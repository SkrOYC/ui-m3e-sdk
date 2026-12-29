import { checkAgentOperability } from "@ui-m3e-sdk/testing";
import type { AgentBridge, ReleaseGateResult } from "@ui-m3e-sdk/testing";

const waitForPressedChange = async (control: Element): Promise<void> => {
  if (control.getAttribute("aria-pressed") !== "false") {
    return;
  }
  // The framework may commit the rendered state after the agent action returns.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    const finish = (): void => {
      observer.disconnect();
      clearTimeout(timeout);
      resolve();
    };
    const observer = new MutationObserver(finish);
    const timeout = setTimeout(finish, 1000);
    observer.observe(control, { attributeFilter: ["aria-pressed"] });
  });
};

export const checkPilotToggle = async (
  bridge: AgentBridge,
  control: Element | null,
  label: string
): Promise<ReleaseGateResult> =>
  await checkAgentOperability({
    action: "setPressed",
    after: "true",
    args: [true],
    before: "false",
    bridge: {
      snapshot: () => bridge.snapshot(),
      act: async (request) => {
        const result = await bridge.act(request);
        if (result.ok && control !== null) {
          await waitForPressedChange(control);
        }
        return result;
      },
    },
    label,
    observe: () => control?.getAttribute("aria-pressed"),
    state: { key: "pressed", value: false },
  });
