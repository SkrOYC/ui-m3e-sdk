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
import type { Page } from "@playwright/test";

export interface Sampling {
  end?: number;
  fps: number;
  start: number;
}

interface ContactSheet {
  duration: number;
  end: number;
  frames: { requested: number; presented: number }[];
  image: string;
  sourceHeight: number;
  sourceWidth: number;
  thumbnailHeight: number;
  thumbnailWidth: number;
}

export const captureContactSheet = async (
  page: Page,
  {
    body,
    contentType,
    label,
  }: { body: Buffer; contentType: string; label: string },
  sampling: Sampling
): Promise<ContactSheet> => {
  const origin = "https://review-motion.invalid";
  await page.route(`${origin}/`, async (route) => {
    await route.fulfill({
      body: "<!doctype html><title>Motion review</title><video muted playsinline></video>",
      contentType: "text/html",
    });
  });
  await page.route(`${origin}/clip`, async (route) => {
    await route.fulfill({ body, contentType });
  });
  await page.goto(origin);

  return await page.evaluate(
    async ({ sampling: { fps, start, end }, sourceLabel }) => {
      const video = document.querySelector("video");
      if (video === null) {
        throw new Error("Missing video element.");
      }
      const response = await fetch("/clip");
      const clip = URL.createObjectURL(await response.blob());

      const present = async (
        event: "loadeddata" | "seeked",
        change: () => void,
        description: string
      ): Promise<number> =>
        // oxlint-disable-next-line promise/avoid-new
        await new Promise((resolve, reject) => {
          let ready = false;
          let presented: number | undefined;
          const listeners = new AbortController();
          const cleanUp = () => {
            clearTimeout(timer);
            listeners.abort();
            video.cancelVideoFrameCallback(callback);
          };
          const finish = () => {
            if (ready && presented !== undefined) {
              cleanUp();
              resolve(presented);
            }
          };
          // Chromium can present the sought frame before dispatching seeked.
          const callback = video.requestVideoFrameCallback((_, frame) => {
            presented = frame.mediaTime;
            finish();
          });
          const timer = setTimeout(() => {
            cleanUp();
            reject(
              new Error(`Timed out waiting for a video frame ${description}.`)
            );
          }, 10_000);
          video.addEventListener(
            event,
            () => {
              ready = true;
              finish();
            },
            { once: true, signal: listeners.signal }
          );
          video.addEventListener(
            "error",
            () => {
              cleanUp();
              const message = video.error?.message ?? "Unknown media error";
              reject(
                new Error(
                  `Chromium could not decode the clip ${description}: ${message}`
                )
              );
            },
            { once: true, signal: listeners.signal }
          );
          change();
        });

      try {
        const firstFrame = await present(
          "loadeddata",
          () => {
            video.src = clip;
          },
          "at the start"
        );
        const {
          duration,
          videoHeight: sourceHeight,
          videoWidth: sourceWidth,
        } = video;
        if (!(
          Number.isFinite(duration) &&
          duration > 0 &&
          sourceWidth > 0 &&
          sourceHeight > 0
        )) {
          throw new Error("Choose a finite video clip with a decoded image.");
        }
        const rangeEnd = end ?? duration;
        if (start >= duration || rangeEnd > duration) {
          throw new Error(
            `Choose a time range within the clip duration of ${duration} s.`
          );
        }

        const times: number[] = [];
        const tolerance = rangeEnd * Number.EPSILON;
        for (let index = 0; ; index += 1) {
          const time = start + index / fps;
          if (time > rangeEnd + tolerance || time >= duration) {
            break;
          }
          if (index === 240) {
            throw new Error(
              "Choose a shorter time range or a lower sampling rate. A sheet holds up to 240 frames."
            );
          }
          times.push(Math.min(time, rangeEnd));
        }

        const scale = Math.min(1, 320 / sourceWidth, 180 / sourceHeight);
        const thumbnailWidth = sourceWidth * scale;
        const thumbnailHeight = sourceHeight * scale;
        const columns = Math.min(4, times.length);
        const rows = Math.ceil(times.length / columns);
        const gap = 12;
        const cellWidth = Math.max(Math.ceil(thumbnailWidth), 176) + gap;
        const cellHeight = Math.ceil(thumbnailHeight) + 32;
        const header = 56;
        const canvas = document.createElement("canvas");
        canvas.width = columns * cellWidth + gap;
        canvas.height = rows * cellHeight + header;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Could not create a 2D canvas.");
        }

        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = "#171717";
        context.font = "14px sans-serif";
        context.fillText(`${fps} fps | ${start}–${rangeEnd} s`, gap, 20);
        context.fillText(sourceLabel, gap, 40, canvas.width - 2 * gap);
        context.font = "12px monospace";

        const frames: ContactSheet["frames"] = [];
        for (const [index, requested] of times.entries()) {
          const presented =
            requested === 0
              ? firstFrame
              : // oxlint-disable-next-line no-await-in-loop
                await present(
                  "seeked",
                  () => {
                    video.currentTime = requested;
                  },
                  `at ${requested} s`
                );
          const x = (index % columns) * cellWidth + gap;
          const y = Math.floor(index / columns) * cellHeight + header;
          context.drawImage(video, x, y, thumbnailWidth, thumbnailHeight);
          context.fillText(
            `${requested.toFixed(3)} s | frame ${presented.toFixed(3)} s`,
            x,
            y + thumbnailHeight + 16,
            cellWidth - gap
          );
          frames.push({ requested, presented });
        }

        return {
          duration,
          end: rangeEnd,
          frames,
          image: canvas.toDataURL().slice("data:image/png;base64,".length),
          sourceHeight,
          sourceWidth,
          thumbnailHeight,
          thumbnailWidth,
        };
      } finally {
        URL.revokeObjectURL(clip);
      }
    },
    { sourceLabel: label, sampling }
  );
};
