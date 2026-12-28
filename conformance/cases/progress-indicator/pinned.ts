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

export type ProgressKind = "circular" | "linear";
export type ProgressState = "determinate" | "indeterminate";
export type ProgressTreatment = "flat" | "wavy";

export interface ProgressTransition {
  readonly action: "advance" | "determine";
  readonly actionLabel: string;
  readonly targetValue: number;
}

export interface ProgressSpecimen {
  readonly context?: "button";
  readonly dual?: boolean;
  readonly id: string;
  readonly kind: ProgressKind;
  readonly label: string;
  readonly size?: number;
  readonly state: ProgressState;
  readonly thickness?: 4 | 8;
  readonly transition?: ProgressTransition;
  readonly treatment?: ProgressTreatment;
  readonly value?: number;
  readonly width?: number;
}

export const pinnedProgressIndicator = {
  circular: {
    activeThickness: 4,
    activeWaveAmplitude: 1.6,
    activeWaveWavelength: 15,
    size: 40,
    trackActiveSpace: 4,
    trackThickness: 4,
    waveSize: 48,
  },
  linear: {
    activeThickness: 4,
    activeWaveAmplitude: 3,
    activeWaveWavelength: 40,
    defaultWidth: 240,
    edgeInset: 4,
    height: 4,
    indeterminateWaveWavelength: 20,
    minWidth: 40,
    stopSize: 4,
    stopTrailingSpace: 0,
    trackActiveSpace: 4,
    trackThickness: 4,
    waveHeight: 10,
  },
} as const;

export const pinnedProgressMotion = {
  circular: {
    additionalRotationDegrees: 360,
    additionalRotationDelayMs: 1500,
    additionalRotationDurationMs: 300,
    cycleMs: 6000,
    globalRotationDegrees: 1080,
    sweepMax: 0.87,
    sweepMin: 0.1,
    sweepHalfCycleMs: 3000,
  },
  determinateValueTransitionMs: 500,
  easings: {
    emphasizedAccelerate: "cubic-bezier(0.3, 0, 0.8, 0.15)",
    emphasizedDecelerate: "cubic-bezier(0.05, 0.7, 0.1, 1)",
    linear: "cubic-bezier(0, 0, 1, 1)",
    standard: "cubic-bezier(0.2, 0, 0, 1)",
  },
  linear: {
    cycleMs: 1750,
    firstHead: { delayMs: 0, durationMs: 1000 },
    firstTail: { delayMs: 250, durationMs: 1000 },
    secondHead: { delayMs: 650, durationMs: 850 },
    secondTail: { delayMs: 900, durationMs: 850 },
  },
  wavePeriodMs: 1000,
} as const;

export const progressColorRoles = {
  active: "primary",
  buttonContainer: "primary",
  buttonContent: "on-primary",
  focus: "secondary",
  stop: "primary",
  track: "secondary-container",
} as const;

export const progressButton = {
  iconPath: "M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z",
  id: "button-download",
  indicatorId: "button-progress",
  label: "Downloading episode",
  text: "Downloading",
} as const;
