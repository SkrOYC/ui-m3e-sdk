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

import { useEffect } from "react";

import { Card } from "../../../packages/react/src/card/index.js";
import { activate, approvalReason, label, variants } from "./shared.js";

interface Props {
  readonly onReady?: () => void;
}

export const Fixture = ({ onReady }: Props): React.JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      {variants.map((variant) => (
        <Card key={variant} variant={variant} data-static={variant}>
          <span>{variant}</span>
        </Card>
      ))}
      <Card
        variant="elevated"
        clickable
        onActivate={activate}
        data-agent-confirm={approvalReason}
      >
        <span>{label}</span>
      </Card>
      <Card clickable disabled>
        <span>Unavailable card</span>
      </Card>
      <output id="card-result" data-count="0" />
    </>
  );
};
