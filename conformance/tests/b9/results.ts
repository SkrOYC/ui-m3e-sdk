import type { Framework } from "../../fixtures/shared.js";

export interface MeasurementSpread {
  readonly minimum: number;
  readonly p25: number;
  readonly median: number;
  readonly p75: number;
  readonly p95: number;
  readonly maximum: number;
}

export interface FrameCallbackOrderProof {
  readonly componentCallbackName: string;
  readonly componentRegistrationOrder: number;
  readonly componentExecutionOrder: number;
  readonly componentFrameTimestampMs: number;
  readonly observerCallbackName: string;
  readonly observerRegistrationOrder: number;
  readonly observerExecutionOrder: number;
  readonly observerFrameTimestampMs: number;
}

export interface InputToEffectSample {
  readonly iteration: number;
  readonly inputEventTimestampMs: number;
  readonly inputProcessingAtMs: number;
  readonly inputDispatchLatencyMs: number;
  readonly effectFrameTimestampMs: number;
  readonly inputToEffectFrameMs: number;
  readonly effectDetail: string;
  readonly startedSettled?: boolean;
  readonly frameCallbackOrder?: FrameCallbackOrderProof;
}

export interface InputToEffectCaseResult {
  readonly type: "input-to-effect";
  readonly id: "button-press" | "menu-open" | "menu-move" | "menu-select";
  readonly framework: Framework;
  readonly workload: string;
  readonly input: string;
  readonly effect: string;
  readonly measuredIterations: number;
  readonly samples: readonly InputToEffectSample[];
  readonly inputToEffectFrameMs: MeasurementSpread;
}

export interface CompositeInputSample {
  readonly iteration: number;
  readonly stepInputToEffectMs: readonly [number, number, number];
  readonly stepLatencySumMs: number;
  readonly openInputToSelectionEffectMs: number;
}

export interface CompositeInputCaseResult {
  readonly type: "composed-input";
  readonly id: "menu-open-move-select";
  readonly framework: Framework;
  readonly workload: string;
  readonly measuredIterations: number;
  readonly samples: readonly CompositeInputSample[];
  readonly stepLatencySumMs: MeasurementSpread;
  readonly openInputToSelectionEffectMs: MeasurementSpread;
}

export interface FrameWindowSample {
  readonly iteration: number;
  readonly frameCount: number;
  readonly intervalCount: number;
  readonly intervalMs: MeasurementSpread;
  readonly longFrameCount: number;
  readonly estimatedMissedFramesAt60Hz: number;
  readonly animationName: string;
  readonly animationAdvancedMs: number;
  readonly intervalsMs: readonly number[];
}

export interface MotionCaseResult {
  readonly type: "sustained-motion";
  readonly id: "loading-indicator-motion";
  readonly framework: Framework;
  readonly workload: string;
  readonly measuredIterations: number;
  readonly windowMs: number;
  readonly longFrameThresholdMs: number;
  readonly totalFrameCount: number;
  readonly frameCountPerWindow: MeasurementSpread;
  readonly intervalCountPerWindow: MeasurementSpread;
  readonly intervalMs: MeasurementSpread;
  readonly totalLongFrames: number;
  readonly totalIntervals: number;
  readonly estimatedMissedFramesAt60Hz: number;
  readonly samples: readonly FrameWindowSample[];
}

export type B9CaseResult =
  | InputToEffectCaseResult
  | CompositeInputCaseResult
  | MotionCaseResult;

export interface HostMetadata {
  readonly cpuModel: string;
  readonly logicalProcessors: number;
  readonly memoryFreeH: string;
  readonly kernel: string;
  readonly os: string;
}

export interface B9RunResult {
  readonly schemaVersion: 1;
  readonly runLabel: string;
  readonly revision: string;
  readonly measuredAt: string;
  readonly workingTreeContainedUncommittedHarness: boolean;
  readonly gitStatusShort: string;
  readonly host: HostMetadata;
  readonly loadAverage: {
    readonly start: string;
    readonly end: string;
  };
  readonly browser: {
    readonly name: string;
    readonly version: string;
  };
  readonly configuration: {
    readonly viewport: {
      readonly width: number;
      readonly height: number;
    };
    readonly reducedMotion: "no-preference";
    readonly warmUpIterations: number;
    readonly measuredIterations: number;
    readonly loadingWindowMs: number;
    readonly longFrameThresholdMs: number;
    readonly inputEffectDefinition: string;
  };
  readonly cases: readonly B9CaseResult[];
}

export const roundMeasurement = (value: number): number =>
  Math.round(value * 1000) / 1000;

export const summarize = (values: readonly number[]): MeasurementSpread => {
  const sorted = values.toSorted((first, second) => first - second);
  const [first] = sorted;
  if (first === undefined || sorted.length === 0) {
    throw new Error("Cannot summarize an empty measurement series.");
  }
  const percentile = (percent: number): number => {
    const rank = (percent / 100) * (sorted.length - 1);
    const lowerIndex = Math.floor(rank);
    const upperIndex = Math.ceil(rank);
    const lower = sorted[lowerIndex] ?? first;
    const upper = sorted[upperIndex] ?? lower;
    return roundMeasurement(lower + (upper - lower) * (rank - lowerIndex));
  };
  return {
    minimum: roundMeasurement(first),
    p25: percentile(25),
    median: percentile(50),
    p75: percentile(75),
    p95: percentile(95),
    maximum: roundMeasurement(sorted.at(-1) ?? first),
  };
};
