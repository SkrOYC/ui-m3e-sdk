export interface SpringParameters {
  readonly dampingRatio: number;
  readonly stiffness: number;
}

export interface SpringSolver {
  readonly position: (elapsedSeconds: number) => number;
  readonly velocity: (elapsedSeconds: number) => number;
}

export const motionSprings = {
  expressive: {
    default: {
      effects: { dampingRatio: 1, stiffness: 1600 },
      spatial: { dampingRatio: 0.8, stiffness: 380 },
    },
    fast: {
      effects: { dampingRatio: 1, stiffness: 3800 },
      spatial: { dampingRatio: 0.6, stiffness: 800 },
    },
    slow: {
      effects: { dampingRatio: 1, stiffness: 800 },
      spatial: { dampingRatio: 0.8, stiffness: 200 },
    },
  },
  standard: {
    default: {
      effects: { dampingRatio: 1, stiffness: 1600 },
      spatial: { dampingRatio: 0.9, stiffness: 700 },
    },
    fast: {
      effects: { dampingRatio: 1, stiffness: 3800 },
      spatial: { dampingRatio: 0.9, stiffness: 1400 },
    },
    slow: {
      effects: { dampingRatio: 1, stiffness: 800 },
      spatial: { dampingRatio: 0.9, stiffness: 300 },
    },
  },
} as const;

export type MotionScheme = keyof typeof motionSprings;
export type MotionSpringSpeed = keyof typeof motionSprings.expressive;
export type MotionSpringUse = keyof typeof motionSprings.expressive.default;

const underdamped = (
  omega: number,
  dampingRatio: number,
  displacement: number,
  velocity: number
): SpringSolver => {
  const decay = dampingRatio * omega;
  const damped = omega * Math.sqrt(1 - dampingRatio * dampingRatio);
  const coefficient = (velocity + decay * displacement) / damped;

  return {
    position: (time) =>
      Math.exp(-decay * time) *
      (displacement * Math.cos(damped * time) +
        coefficient * Math.sin(damped * time)),
    velocity: (time) => {
      const cosine = Math.cos(damped * time);
      const sine = Math.sin(damped * time);

      return (
        Math.exp(-decay * time) *
        ((coefficient * damped - decay * displacement) * cosine -
          (displacement * damped + decay * coefficient) * sine)
      );
    },
  };
};

const criticallyDamped = (
  omega: number,
  displacement: number,
  velocity: number
): SpringSolver => {
  const coefficient = velocity + omega * displacement;

  return {
    position: (time) =>
      Math.exp(-omega * time) * (displacement + coefficient * time),
    velocity: (time) =>
      Math.exp(-omega * time) *
      (coefficient - omega * (displacement + coefficient * time)),
  };
};

const overdamped = (
  omega: number,
  dampingRatio: number,
  displacement: number,
  velocity: number
): SpringSolver => {
  const root = Math.sqrt(dampingRatio * dampingRatio - 1);
  const fast = -omega * (dampingRatio + root);
  const slow = -omega * (dampingRatio - root);
  const slowWeight = (velocity - fast * displacement) / (slow - fast);
  const fastWeight = displacement - slowWeight;

  return {
    position: (time) =>
      slowWeight * Math.exp(slow * time) + fastWeight * Math.exp(fast * time),
    velocity: (time) =>
      slowWeight * slow * Math.exp(slow * time) +
      fastWeight * fast * Math.exp(fast * time),
  };
};

export const createSpring = (
  parameters: SpringParameters,
  initialDisplacement: number,
  initialVelocity = 0
): SpringSolver => {
  const omega = Math.sqrt(parameters.stiffness);
  const { dampingRatio } = parameters;

  if (Math.abs(dampingRatio - 1) < 1e-6) {
    return criticallyDamped(omega, initialDisplacement, initialVelocity);
  }

  if (dampingRatio < 1) {
    return underdamped(
      omega,
      dampingRatio,
      initialDisplacement,
      initialVelocity
    );
  }

  return overdamped(omega, dampingRatio, initialDisplacement, initialVelocity);
};

export interface SpringSettleOptions {
  readonly positionTolerance?: number;
  readonly velocityTolerance?: number;
  readonly stepSeconds?: number;
  readonly limitSeconds?: number;
}

export const springSettleTime = (
  solver: SpringSolver,
  options: SpringSettleOptions = {}
): number => {
  const positionTolerance = options.positionTolerance ?? 1e-3;
  const velocityTolerance = options.velocityTolerance ?? 1e-2;
  const step = options.stepSeconds ?? 1 / 240;
  const limit = options.limitSeconds ?? 10;

  for (let time = 0; time <= limit; time += step) {
    if (
      Math.abs(solver.position(time)) <= positionTolerance &&
      Math.abs(solver.velocity(time)) <= velocityTolerance
    ) {
      return time;
    }
  }

  return limit;
};

export interface SpringLinearOptions extends SpringSettleOptions {
  readonly from?: number;
  readonly to?: number;
  readonly durationSeconds?: number;
  readonly sampleStepSeconds?: number;
  readonly precision?: number;
}

export interface SpringLinearEasing {
  readonly css: string;
  readonly durationSeconds: number;
  readonly samples: readonly number[];
}

const rounded = (value: number, precision: number): string =>
  String(Math.round(value * 10 ** precision) / 10 ** precision);

export const sampleSpringLinear = (
  parameters: SpringParameters,
  options: SpringLinearOptions = {}
): SpringLinearEasing => {
  const from = options.from ?? 0;
  const to = options.to ?? 1;
  const distance = to - from;

  if (Math.abs(distance) < 1e-9) {
    return { css: "linear(0 0%, 1 100%)", durationSeconds: 0, samples: [0, 1] };
  }

  const solver = createSpring(parameters, from - to, 0);
  const duration =
    options.durationSeconds ??
    springSettleTime(solver, {
      limitSeconds: options.limitSeconds,
      positionTolerance: options.positionTolerance,
      stepSeconds: options.stepSeconds,
      velocityTolerance: options.velocityTolerance,
    });
  const step = options.sampleStepSeconds ?? 1 / 120;
  const precision = options.precision ?? 4;

  if (!(duration > 0) || !(step > 0)) {
    return { css: "linear(0 0%, 1 100%)", durationSeconds: 0, samples: [0, 1] };
  }

  const samples: number[] = [];
  const stops: string[] = [];

  // Each stop carries its exact percentage of the duration: the samples are
  // not evenly spaced once the endpoint is appended, so implicit CSS stop
  // timing would misplace every value.
  for (let index = 0; index * step < duration; index += 1) {
    const time = index * step;
    const percentage = Number(rounded((time / duration) * 100, 4));

    if (percentage >= 100) {
      break;
    }

    const progress = 1 + solver.position(time) / distance;
    samples.push(progress);
    stops.push(`${rounded(progress, precision)} ${String(percentage)}%`);
  }

  samples.push(1);
  stops.push("1 100%");

  return {
    css: `linear(${stops.join(", ")})`,
    durationSeconds: duration,
    samples,
  };
};

export interface VelocitySpringSnapshot {
  readonly position: number;
  readonly target: number;
  readonly velocity: number;
  readonly reducedMotion: boolean;
}

export interface VelocitySpring {
  readonly setTarget: (target: number) => void;
  readonly setReducedMotion: (reducedMotion: boolean) => void;
  readonly snapshot: () => VelocitySpringSnapshot;
}

export interface VelocitySpringOptions {
  readonly initialValue: number;
  readonly initialTarget?: number;
  readonly parameters: SpringParameters;
  readonly reducedMotion?: boolean;
  readonly nowMilliseconds?: () => number;
}

export const createVelocitySpring = (
  options: VelocitySpringOptions
): VelocitySpring => {
  // Vetted default clock for the raw Date.now lint ban; callers inject nowMilliseconds.
  const now = options.nowMilliseconds ?? ((): number => Date.now());
  let target = options.initialTarget ?? options.initialValue;
  let epoch = now();
  let solver = createSpring(
    options.parameters,
    options.initialValue - target,
    0
  );
  let reducedMotion = options.reducedMotion ?? false;

  const read = (): VelocitySpringSnapshot => {
    if (reducedMotion) {
      return {
        position: target,
        reducedMotion,
        target,
        velocity: 0,
      };
    }

    const elapsed = Math.max(0, (now() - epoch) / 1000);

    return {
      position: target + solver.position(elapsed),
      reducedMotion,
      target,
      velocity: solver.velocity(elapsed),
    };
  };

  const retarget = (nextTarget: number): void => {
    const current = read();
    target = nextTarget;
    epoch = now();
    if (reducedMotion) {
      solver = createSpring(options.parameters, 0, 0);
      return;
    }

    solver = createSpring(
      options.parameters,
      current.position - target,
      current.velocity
    );
  };

  return {
    setReducedMotion: (nextReducedMotion) => {
      if (nextReducedMotion === reducedMotion) {
        return;
      }

      const current = read();
      reducedMotion = nextReducedMotion;
      epoch = now();
      solver = createSpring(
        options.parameters,
        nextReducedMotion ? 0 : current.position - target,
        nextReducedMotion ? 0 : current.velocity
      );
    },
    setTarget: retarget,
    snapshot: () => {
      if (!reducedMotion) {
        return read();
      }

      return {
        position: target,
        reducedMotion,
        target,
        velocity: 0,
      };
    },
  };
};
