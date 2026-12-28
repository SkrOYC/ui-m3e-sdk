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

import type { JSX } from "react";

import { progressButton } from "./pinned.js";
import { progressModel } from "./shared.js";
import type {
  ProgressModel,
  ProgressPart,
  ProgressSpecimen,
} from "./shared.js";

const Part = ({ part }: { readonly part: ProgressPart }): JSX.Element => (
  <path
    aria-hidden="true"
    data-progress-piece={part.piece}
    data-ui-m3e={part.role === "active" ? "progress-active" : "progress-track"}
    d={part.d}
  >
    {part.values === undefined ? null : (
      <animate
        attributeName="d"
        calcMode="linear"
        dur="1s"
        repeatCount="indefinite"
        values={part.values.join(";")}
      />
    )}
  </path>
);

const Paths = ({ model }: { readonly model: ProgressModel }): JSX.Element => {
  const content = (
    <>
      {model.track.map((part) => (
        <Part key={`track-${part.piece}`} part={part} />
      ))}
      {model.active.map((part) => (
        <Part key={`active-${part.piece}`} part={part} />
      ))}
    </>
  );
  if (model.geometry.kind === "circular" && model.rotations) {
    return (
      <g data-progress-rotation="global">
        <g data-progress-rotation="extra">{content}</g>
      </g>
    );
  }
  return content;
};

const Indicator = ({
  model,
}: {
  readonly model: ProgressModel;
}): JSX.Element => (
  <div {...model.rootAttributes}>
    <svg aria-hidden="true" focusable="false" viewBox={model.viewBox}>
      <Paths model={model} />
      {model.stop === undefined ? null : (
        <circle
          aria-hidden="true"
          cx={String(model.stop.cx)}
          cy={String(model.stop.cy)}
          data-ui-m3e="progress-stop"
          r={String(model.stop.r)}
        />
      )}
    </svg>
  </div>
);

export const ProgressIndicator = ({
  specimen,
}: {
  readonly specimen: ProgressSpecimen;
}): JSX.Element => {
  const model = progressModel(specimen);
  if (model.button === undefined) {
    return <Indicator model={model} />;
  }
  return (
    <button type="button" {...model.button.attributes}>
      <span aria-hidden="true" data-progress-button-icon="">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d={progressButton.iconPath} />
        </svg>
      </span>
      <span data-progress-button-label="">{model.button.label}</span>
      <Indicator model={model} />
    </button>
  );
};
