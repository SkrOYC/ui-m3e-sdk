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

import { pinnedProgressIndicator } from "./pinned.js";
import type { ProgressSpecimen, ProgressTreatment } from "./pinned.js";

const formatNumber = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  if (Object.is(rounded, -0)) {
    return "0";
  }
  const text = rounded.toFixed(1);
  return text.replace(/\.?0+$/u, "") || "0";
};

const point = (x: number, y: number): string =>
  `${formatNumber(x)} ${formatNumber(y)}`;

interface HermiteSegment {
  readonly c1x: number;
  readonly c1y: number;
  readonly c2x: number;
  readonly c2y: number;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

const segmentLength = (segment: HermiteSegment): number => {
  let length = 0;
  let previousX = segment.x0;
  let previousY = segment.y0;
  const steps = 16;
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps;
    const omt = 1 - t;
    const x =
      omt ** 3 * segment.x0 +
      3 * omt ** 2 * t * segment.c1x +
      3 * omt * t ** 2 * segment.c2x +
      t ** 3 * segment.x1;
    const y =
      omt ** 3 * segment.y0 +
      3 * omt ** 2 * t * segment.c1y +
      3 * omt * t ** 2 * segment.c2y +
      t ** 3 * segment.y1;
    length += Math.hypot(x - previousX, y - previousY);
    previousX = x;
    previousY = y;
  }
  return length;
};

const hermiteD = (
  segments: readonly HermiteSegment[],
  close: boolean
): string => {
  const [first] = segments;
  if (first === undefined) {
    return "";
  }
  const commands = [`M ${point(first.x0, first.y0)}`];
  for (const segment of segments) {
    commands.push(
      `C ${point(segment.c1x, segment.c1y)} ${point(segment.c2x, segment.c2y)} ${point(segment.x1, segment.y1)}`
    );
  }
  if (close) {
    commands.push("Z");
  }
  return commands.join(" ");
};

const segmentsLength = (segments: readonly HermiteSegment[]): number =>
  segments.reduce((total, segment) => total + segmentLength(segment), 0);

const linearLineD = (
  contentWidth: number,
  height: number,
  thickness: number
): string => {
  const cap = thickness / 2;
  const y = height / 2;
  return `M ${point(cap, y)} L ${point(contentWidth - cap, y)}`;
};

const linearWaveSegments = (
  contentWidth: number,
  height: number,
  thickness: number,
  amplitude: number,
  wavelength: number,
  phase: number
): HermiteSegment[] => {
  const cap = thickness / 2;
  const xStart = cap;
  const xEnd = contentWidth - cap;
  const centerY = height / 2;
  const segmentCount = Math.max(
    1,
    Math.ceil((xEnd - xStart) / (wavelength / 3))
  );
  const step = (xEnd - xStart) / segmentCount;
  const waveNumber = (2 * Math.PI) / wavelength;
  const segments: HermiteSegment[] = [];
  for (let index = 0; index < segmentCount; index += 1) {
    const x0 = xStart + index * step;
    const x1 = x0 + step;
    const angle0 = waveNumber * (x0 - xStart) + phase;
    const angle1 = waveNumber * (x1 - xStart) + phase;
    const y0 = centerY + amplitude * Math.sin(angle0);
    const y1 = centerY + amplitude * Math.sin(angle1);
    const slope0 = amplitude * waveNumber * Math.cos(angle0);
    const slope1 = amplitude * waveNumber * Math.cos(angle1);
    segments.push({
      c1x: x0 + step / 3,
      c1y: y0 + (slope0 * step) / 3,
      c2x: x1 - step / 3,
      c2y: y1 - (slope1 * step) / 3,
      x0,
      x1,
      y0,
      y1,
    });
  }
  return segments;
};

const circleD = (center: number, radius: number): string => {
  const top = center - radius;
  const bottom = center + radius;
  const r = formatNumber(radius);
  const c = formatNumber(center);
  const topText = formatNumber(top);
  const bottomText = formatNumber(bottom);
  return `M ${c} ${topText} A ${r} ${r} 0 1 1 ${c} ${bottomText} A ${r} ${r} 0 1 1 ${c} ${topText} Z`;
};

interface CircularPoint {
  readonly dx: number;
  readonly dy: number;
  readonly x: number;
  readonly y: number;
}

const circularWavePoint = (
  center: number,
  radius: number,
  amplitude: number,
  waves: number,
  phase: number,
  angle: number
): CircularPoint => {
  const theta = -Math.PI / 2 + angle;
  const radialPhase = waves * angle + phase;
  const radial = radius + amplitude * Math.sin(radialPhase);
  const radialDerivative = amplitude * waves * Math.cos(radialPhase);
  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);
  return {
    dx: radialDerivative * cosTheta - radial * sinTheta,
    dy: radialDerivative * sinTheta + radial * cosTheta,
    x: center + radial * cosTheta,
    y: center + radial * sinTheta,
  };
};

const circularWaveSegments = (
  center: number,
  radius: number,
  amplitude: number,
  waves: number,
  phase: number
): HermiteSegment[] => {
  const count = Math.max(8, waves * 3);
  const step = (2 * Math.PI) / count;
  const segments: HermiteSegment[] = [];
  for (let index = 0; index < count; index += 1) {
    const angle0 = index * step;
    const angle1 = angle0 + step;
    const start = circularWavePoint(
      center,
      radius,
      amplitude,
      waves,
      phase,
      angle0
    );
    const end = circularWavePoint(
      center,
      radius,
      amplitude,
      waves,
      phase,
      angle1
    );
    segments.push({
      c1x: start.x + (start.dx * step) / 3,
      c1y: start.y + (start.dy * step) / 3,
      c2x: end.x - (end.dx * step) / 3,
      c2y: end.y - (end.dy * step) / 3,
      x0: start.x,
      x1: end.x,
      y0: start.y,
      y1: end.y,
    });
  }
  return segments;
};

export const wavePhaseSamples = 9;

export const wavePhaseAt = (index: number): number =>
  (index / (wavePhaseSamples - 1)) * 2 * Math.PI;

export interface LinearGeometry {
  readonly activeLength: number;
  readonly activePathD: string;
  readonly activeValues?: readonly string[];
  readonly amplitude: number;
  readonly arcRatio: number;
  readonly cap: number;
  readonly contentWidth: number;
  readonly gapFraction: number;
  readonly gapPx: number;
  readonly geometryKey: string;
  readonly height: number;
  readonly kind: "linear";
  readonly lineLength: number;
  readonly stopCx?: number;
  readonly stopCy?: number;
  readonly stopR?: number;
  readonly thickness: number;
  readonly trackPathD: string;
  readonly waveActive: boolean;
  readonly wavelength: number;
  readonly width: number;
}

export interface CircularGeometry {
  readonly activeLength: number;
  readonly activePathD: string;
  readonly activeValues?: readonly string[];
  readonly amplitude: number;
  readonly center: number;
  readonly gapFraction: number;
  readonly geometryKey: string;
  readonly kind: "circular";
  readonly outer: number;
  readonly radius: number;
  readonly thickness: number;
  readonly trackLength: number;
  readonly trackPathD: string;
  readonly waveActive: boolean;
  readonly wavelength: number;
  readonly waves: number;
}

export type ProgressGeometry = LinearGeometry | CircularGeometry;

const resolvedTreatment = (specimen: ProgressSpecimen): ProgressTreatment =>
  specimen.treatment ?? "flat";

const determinateValue = (specimen: ProgressSpecimen): number =>
  specimen.value ?? 0;

const waveAmplitudeActive = (specimen: ProgressSpecimen): boolean => {
  if (resolvedTreatment(specimen) !== "wavy") {
    return false;
  }
  if (specimen.state === "indeterminate") {
    return true;
  }
  const value = determinateValue(specimen);
  return value > 10 && value < 95;
};

export const linearGeometry = (specimen: ProgressSpecimen): LinearGeometry => {
  const treatment = resolvedTreatment(specimen);
  const thickness =
    specimen.thickness ?? pinnedProgressIndicator.linear.activeThickness;
  const width = specimen.width ?? pinnedProgressIndicator.linear.defaultWidth;
  const contentWidth = width - pinnedProgressIndicator.linear.edgeInset * 2;
  const lineLength = contentWidth - thickness;
  const cap = thickness / 2;
  const isWavy = treatment === "wavy";
  let wavelength = 0;
  if (isWavy) {
    wavelength =
      specimen.state === "indeterminate"
        ? pinnedProgressIndicator.linear.indeterminateWaveWavelength
        : pinnedProgressIndicator.linear.activeWaveWavelength;
  }
  const maxAmplitude = pinnedProgressIndicator.linear.activeWaveAmplitude;
  const amplitude = waveAmplitudeActive(specimen) ? maxAmplitude : 0;
  const height = isWavy ? thickness + maxAmplitude * 2 : thickness;
  const waveActive = amplitude > 0;
  const gapPx = pinnedProgressIndicator.linear.trackActiveSpace + thickness;
  const trackPathD = linearLineD(contentWidth, height, thickness);
  let activePathD = trackPathD;
  let activeLength = lineLength;
  let activeValues: string[] | undefined;
  if (waveActive) {
    const initialSegments = linearWaveSegments(
      contentWidth,
      height,
      thickness,
      amplitude,
      wavelength,
      0
    );
    activePathD = hermiteD(initialSegments, false);
    activeLength = segmentsLength(initialSegments);
    activeValues = Array.from({ length: wavePhaseSamples }, (_, index) => {
      const segments = linearWaveSegments(
        contentWidth,
        height,
        thickness,
        amplitude,
        wavelength,
        wavePhaseAt(index)
      );
      return index === wavePhaseSamples - 1
        ? hermiteD(initialSegments, false)
        : hermiteD(segments, false);
    });
  }
  const geometryKey = `linear-${treatment}-t${formatNumber(thickness)}-w${String(width)}-l${formatNumber(wavelength)}-a${waveActive ? "1" : "0"}`;
  const centreY = height / 2;
  const stopOffset = 0;
  return {
    activeLength,
    activePathD,
    ...(activeValues === undefined ? {} : { activeValues }),
    amplitude,
    arcRatio: activeLength / lineLength,
    cap,
    contentWidth,
    gapFraction: gapPx / contentWidth,
    gapPx,
    geometryKey,
    height,
    kind: "linear",
    lineLength,
    stopCx:
      contentWidth - pinnedProgressIndicator.linear.stopSize / 2 - stopOffset,
    stopCy: centreY,
    stopR: pinnedProgressIndicator.linear.stopSize / 2,
    thickness,
    trackPathD,
    waveActive,
    wavelength,
    width,
  };
};

export const circularGeometry = (
  specimen: ProgressSpecimen
): CircularGeometry => {
  const treatment = resolvedTreatment(specimen);
  const isWavy = treatment === "wavy";
  const thicknessOverride = specimen.thickness;
  let scale = 1;
  let thickness: number;
  let outer: number;
  let radius: number;
  let gap: number;
  let amplitudeToken: number;
  let wavelengthToken: number;
  if (isWavy) {
    if (thicknessOverride === 8) {
      thickness = 8;
      outer = pinnedProgressIndicator.circular.waveSize + 4;
      radius =
        outer / 2 -
        thickness / 2 -
        pinnedProgressIndicator.circular.activeWaveAmplitude;
      gap = pinnedProgressIndicator.circular.trackActiveSpace;
      amplitudeToken = pinnedProgressIndicator.circular.activeWaveAmplitude;
      wavelengthToken = pinnedProgressIndicator.circular.activeWaveWavelength;
    } else {
      const baseOuter = pinnedProgressIndicator.circular.waveSize;
      outer = specimen.size ?? baseOuter;
      scale = outer / baseOuter;
      thickness = pinnedProgressIndicator.circular.activeThickness * scale;
      radius =
        (baseOuter / 2 -
          pinnedProgressIndicator.circular.activeThickness / 2 -
          pinnedProgressIndicator.circular.activeWaveAmplitude) *
        scale;
      gap = pinnedProgressIndicator.circular.trackActiveSpace * scale;
      amplitudeToken =
        pinnedProgressIndicator.circular.activeWaveAmplitude * scale;
      wavelengthToken =
        pinnedProgressIndicator.circular.activeWaveWavelength * scale;
    }
  } else if (thicknessOverride === 8) {
    thickness = 8;
    outer = pinnedProgressIndicator.circular.size + 4;
    radius = outer / 2 - thickness / 2;
    gap = pinnedProgressIndicator.circular.trackActiveSpace;
    amplitudeToken = 0;
    wavelengthToken = 0;
  } else {
    const baseOuter = pinnedProgressIndicator.circular.size;
    outer = specimen.size ?? baseOuter;
    scale = outer / baseOuter;
    thickness = pinnedProgressIndicator.circular.activeThickness * scale;
    radius =
      (baseOuter / 2 - pinnedProgressIndicator.circular.activeThickness / 2) *
      scale;
    gap = pinnedProgressIndicator.circular.trackActiveSpace * scale;
    amplitudeToken = 0;
    wavelengthToken = 0;
  }
  const center = outer / 2;
  const trackLength = 2 * Math.PI * radius;
  const waveActive = isWavy && waveAmplitudeActive(specimen);
  const gapFraction = (gap + thickness) / trackLength;
  let waves = 0;
  let wavelength = 0;
  let activeLength = trackLength;
  let activePathD = circleD(center, radius);
  let activeValues: string[] | undefined;
  if (isWavy) {
    waves = Math.max(1, Math.round(trackLength / wavelengthToken));
    wavelength = trackLength / waves;
  }
  if (waveActive) {
    const initialSegments = circularWaveSegments(
      center,
      radius,
      amplitudeToken,
      waves,
      0
    );
    activePathD = hermiteD(initialSegments, true);
    activeLength = segmentsLength(initialSegments);
    activeValues = Array.from({ length: wavePhaseSamples }, (_, index) => {
      const segments = circularWaveSegments(
        center,
        radius,
        amplitudeToken,
        waves,
        wavePhaseAt(index)
      );
      return index === wavePhaseSamples - 1
        ? hermiteD(initialSegments, true)
        : hermiteD(segments, true);
    });
  }
  const geometryKey = `circular-${treatment}-s${formatNumber(outer)}-t${formatNumber(thickness)}-a${waveActive ? "1" : "0"}`;
  return {
    activeLength,
    activePathD,
    ...(activeValues === undefined ? {} : { activeValues }),
    amplitude: waveActive ? amplitudeToken : 0,
    center,
    gapFraction,
    geometryKey,
    kind: "circular",
    outer,
    radius,
    thickness,
    trackLength,
    trackPathD: circleD(center, radius),
    waveActive,
    wavelength,
    waves,
  };
};

export const progressGeometry = (
  specimen: ProgressSpecimen
): ProgressGeometry =>
  specimen.kind === "linear"
    ? linearGeometry(specimen)
    : circularGeometry(specimen);
