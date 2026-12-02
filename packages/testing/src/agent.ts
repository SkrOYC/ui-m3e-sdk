import { gateResult } from "./result.js";
import type { ReleaseGateResult } from "./result.js";

interface AgentStep {
  ref: string;
  action: string;
  args?: unknown[];
}

export interface AgentEntry {
  readonly ref: string;
  readonly label?: string;
  readonly offPage?: boolean;
  readonly actions: readonly string[];
  readonly [state: string]: unknown;
}

export interface AgentBridge {
  readonly snapshot: () => readonly AgentEntry[];
  readonly act: (request: {
    steps: AgentStep[];
  }) => Promise<{ readonly ok: boolean }>;
}

export interface AgentActionCase {
  readonly bridge: AgentBridge;
  readonly label: string;
  readonly action: string;
  readonly args?: readonly unknown[];
  readonly state: { readonly key: string; readonly value: unknown };
  readonly observe: () => unknown;
  readonly before: unknown;
  readonly after: unknown;
}

const findEntry = ({
  bridge,
  label,
}: AgentActionCase): AgentEntry | undefined => {
  const matches = bridge
    .snapshot()
    .filter((entry) => entry.offPage !== true && entry.label === label);
  return matches.length === 1 ? matches[0] : undefined;
};

const actionProblem = (actionCase: AgentActionCase): string | undefined => {
  const { label, action, state, observe, before, after } = actionCase;
  const entry = findEntry(actionCase);
  if (!label.trim() || entry === undefined) {
    return `Expected exactly one active component named "${label}".`;
  }
  if (!entry.actions.includes(action)) {
    return `"${label}" does not expose the "${action}" action.`;
  }
  if (!(state.key in entry) || !Object.is(entry[state.key], state.value)) {
    return `"${label}" does not expose the expected initial "${state.key}" state.`;
  }
  if (!Object.is(observe(), before) || Object.is(before, after)) {
    return "Provide an action with the expected initial effect and a different resulting effect.";
  }
  return undefined;
};

const act = async ({
  bridge,
  label,
  action,
  args,
}: AgentActionCase): Promise<boolean> => {
  const result = await bridge.act({
    steps: [{ action, args: args && [...args], ref: label }],
  });
  return result.ok;
};

export const checkAgentOperability = async (
  actionCase: AgentActionCase
): Promise<ReleaseGateResult> => {
  const problem = actionProblem(actionCase);
  if (problem !== undefined) {
    return gateResult("agent-operability", [problem]);
  }
  const accepted = await act(actionCase);
  return gateResult(
    "agent-operability",
    accepted && Object.is(actionCase.observe(), actionCase.after)
      ? []
      : [
          `"${actionCase.action}" did not update "${actionCase.label}" to the expected state.`,
        ]
  );
};

export interface AgentApprovalCase extends AgentActionCase {
  readonly confirmation: string;
  readonly setApproval: (
    decide: (confirmation?: string) => boolean | Promise<boolean>
  ) => void;
  readonly changeCount: () => number;
}

export const checkAgentApproval = async (
  actionCase: AgentApprovalCase
): Promise<ReleaseGateResult> => {
  const problem = actionProblem(actionCase);
  if (problem !== undefined) {
    return gateResult("agent-approval", [problem]);
  }

  const { setApproval, confirmation, changeCount, before, after } = actionCase;
  const failures: string[] = [];
  const initialChanges = changeCount();
  const requestDecision = async (approve: boolean): Promise<boolean> => {
    let requests = 0;
    setApproval(async (prompt) => {
      requests += 1;
      if (prompt !== confirmation || !prompt.trim()) {
        failures.push(
          "The application received the wrong confirmation prompt."
        );
      }
      await Promise.resolve();
      if (
        !Object.is(actionCase.observe(), before) ||
        changeCount() !== initialChanges
      ) {
        failures.push(
          "The action changed state before the application decided."
        );
      }
      return approve;
    });

    const accepted = await act(actionCase);
    if (requests !== 1) {
      failures.push(
        `Expected one application approval request, got ${requests}.`
      );
    }
    return accepted;
  };

  try {
    const acceptedWithoutConsent = await requestDecision(false);
    if (
      acceptedWithoutConsent ||
      !Object.is(actionCase.observe(), before) ||
      changeCount() !== initialChanges
    ) {
      failures.push("The denied action was accepted or changed state.");
    } else {
      const acceptedWithConsent = await requestDecision(true);
      if (
        !acceptedWithConsent ||
        !Object.is(actionCase.observe(), after) ||
        changeCount() <= initialChanges
      ) {
        failures.push("The approved action did not change state.");
      }
    }
  } finally {
    setApproval(() => false);
  }
  return gateResult("agent-approval", failures);
};

export interface AgentVetoCase extends AgentActionCase {
  readonly readChangeSources: () => readonly string[];
  readonly setVeto: (veto: boolean) => void;
}

export const checkAgentVeto = async (
  actionCase: AgentVetoCase
): Promise<ReleaseGateResult> => {
  const problem = actionProblem(actionCase);
  if (problem !== undefined) {
    return gateResult("agent-veto", [problem]);
  }

  const { readChangeSources, setVeto, before, after } = actionCase;
  const failures: string[] = [];
  try {
    const initialChanges = readChangeSources().length;
    setVeto(true);
    await act(actionCase);
    const vetoedSources = readChangeSources().slice(initialChanges);
    if (
      vetoedSources.length === 0 ||
      vetoedSources.some((source) => source !== "agent")
    ) {
      failures.push(
        'The application did not receive the vetoed change with source "agent".'
      );
    }
    if (Object.is(actionCase.observe(), before)) {
      const changesBeforeConsent = readChangeSources().length;
      setVeto(false);
      const accepted = await act(actionCase);
      const allowedSources = readChangeSources().slice(changesBeforeConsent);
      if (
        !accepted ||
        !Object.is(actionCase.observe(), after) ||
        allowedSources.length === 0 ||
        allowedSources.some((source) => source !== "agent")
      ) {
        failures.push('The allowed change did not apply with source "agent".');
      }
    } else {
      failures.push("The change was applied despite the application veto.");
    }
  } finally {
    setVeto(false);
  }
  return gateResult("agent-veto", failures);
};
