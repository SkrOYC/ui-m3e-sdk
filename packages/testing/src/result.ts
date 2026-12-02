export type ReleaseGateName =
  | "accessibility"
  | "theme-contrast"
  | "touch-target"
  | "agent-operability"
  | "agent-approval"
  | "agent-veto"
  | "server-equivalence"
  | "parity"
  | "host-style-isolation"
  | "rtl"
  | "reduced-motion"
  | "forced-colors";

export interface ReleaseGateResult {
  readonly name: ReleaseGateName;
  readonly pass: boolean;
  readonly failures: readonly string[];
}

export const gateResult = (
  name: ReleaseGateName,
  failures: readonly string[]
): ReleaseGateResult => ({ failures, name, pass: failures.length === 0 });
