export const elevationLevels = {
  level0: 0,
  level1: 1,
  level2: 3,
  level3: 6,
  level4: 8,
  level5: 12,
} as const;

export type ElevationLevelName = keyof typeof elevationLevels;
export type InteractionState =
  | "dragged"
  | "pressed"
  | "focused"
  | "hovered"
  | "rest";

export const interactionStateLayerOpacities = {
  dragged: 0.16,
  focused: 0.1,
  hovered: 0.08,
  pressed: 0.1,
} as const;

export interface InteractionFeedbackInput {
  readonly dragged?: boolean;
  readonly pressed?: boolean;
  readonly focused?: boolean;
  readonly hovered?: boolean;
}

export interface InteractionFeedback {
  readonly state: InteractionState;
  readonly stateLayerOpacity: number;
  readonly focusIndication: {
    readonly visible: boolean;
    readonly color: string;
    readonly stateLayerOpacity: number;
  };
}

export const interactionState = (
  input: InteractionFeedbackInput
): InteractionState => {
  if (input.dragged === true) {
    return "dragged";
  }

  if (input.pressed === true) {
    return "pressed";
  }

  if (input.focused === true) {
    return "focused";
  }

  if (input.hovered === true) {
    return "hovered";
  }

  return "rest";
};

export const interactionFeedback = (
  input: InteractionFeedbackInput
): InteractionFeedback => {
  const state = interactionState(input);

  return {
    focusIndication: {
      color: "var(--md-sys-color-secondary)",
      stateLayerOpacity: interactionStateLayerOpacities.focused,
      // Pressing never removes focus, and the indication follows focus, not
      // the state-layer precedence: Material's focus ring stays visible while
      // a focused control is pressed.
      visible: input.focused === true,
    },
    state,
    stateLayerOpacity:
      state === "rest" ? 0 : interactionStateLayerOpacities[state],
  };
};

export type ElevationState = Exclude<InteractionState, "rest"> | "rest";
export type ElevationFeedback = Readonly<
  Record<ElevationState, ElevationLevelName>
>;

export const resolveElevation = (
  elevations: ElevationFeedback,
  input: InteractionFeedbackInput
): ElevationLevelName => elevations[interactionState(input)];
