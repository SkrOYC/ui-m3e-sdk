import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFillScheduler } from "./fill-scheduler.js";
import type { FillSchedulerDocument } from "./fill-scheduler.js";

class FakeDocument implements FillSchedulerDocument {
  readyState: DocumentReadyState;
  readonly #events = new EventTarget();

  constructor(readyState: DocumentReadyState) {
    this.readyState = readyState;
  }

  addEventListener(
    type: "DOMContentLoaded",
    listener: EventListener,
    options?: AddEventListenerOptions
  ): void {
    this.#events.addEventListener(type, listener, options);
  }

  removeEventListener(type: "DOMContentLoaded", listener: EventListener): void {
    this.#events.removeEventListener(type, listener);
  }

  dispatchDomContentLoaded(): void {
    this.readyState = "interactive";
    this.#events.dispatchEvent(new Event("DOMContentLoaded"));
  }
}

describe("fill scheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("defers a fill to the next zero-millisecond task when ready", () => {
    const document = new FakeDocument("complete");
    const fill = vi.fn<() => void>();
    const scheduler = createFillScheduler(document, fill);

    scheduler.schedule();

    expect(fill).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(fill).toHaveBeenCalledOnce();
  });

  it("waits for DOMContentLoaded before deferring a fill", () => {
    const document = new FakeDocument("loading");
    const fill = vi.fn<() => void>();
    const scheduler = createFillScheduler(document, fill);

    scheduler.schedule();
    vi.advanceTimersByTime(0);
    expect(fill).not.toHaveBeenCalled();

    document.dispatchDomContentLoaded();
    expect(fill).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(fill).toHaveBeenCalledOnce();
  });

  it("fills synchronously when ready if deferral is disabled", () => {
    const document = new FakeDocument("complete");
    const fill = vi.fn<() => void>();
    const scheduler = createFillScheduler(document, fill, {
      deferWhenReady: false,
    });

    scheduler.schedule();

    expect(fill).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(0);
    expect(fill).toHaveBeenCalledOnce();
  });

  it("still waits for DOMContentLoaded if deferral is disabled while loading", () => {
    const document = new FakeDocument("loading");
    const fill = vi.fn<() => void>();
    const scheduler = createFillScheduler(document, fill, {
      deferWhenReady: false,
    });

    scheduler.schedule();
    document.dispatchDomContentLoaded();
    expect(fill).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(fill).toHaveBeenCalledOnce();
  });

  it("cancels pending timers and removes the DOMContentLoaded listener", () => {
    const readyDocument = new FakeDocument("complete");
    const readyFill = vi.fn<() => void>();
    const readyScheduler = createFillScheduler(readyDocument, readyFill);
    readyScheduler.schedule();
    readyScheduler.cancel();
    vi.advanceTimersByTime(0);
    expect(readyFill).not.toHaveBeenCalled();

    const loadingDocument = new FakeDocument("loading");
    const loadingFill = vi.fn<() => void>();
    const loadingScheduler = createFillScheduler(loadingDocument, loadingFill);
    loadingScheduler.schedule();
    loadingScheduler.cancel();
    loadingDocument.dispatchDomContentLoaded();
    vi.advanceTimersByTime(0);
    expect(loadingFill).not.toHaveBeenCalled();
  });

  it("cancels a deferred fill scheduled by DOMContentLoaded", () => {
    const document = new FakeDocument("loading");
    const fill = vi.fn<() => void>();
    const scheduler = createFillScheduler(document, fill);

    scheduler.schedule();
    document.dispatchDomContentLoaded();
    scheduler.cancel();
    vi.advanceTimersByTime(0);

    expect(fill).not.toHaveBeenCalled();
  });
});
