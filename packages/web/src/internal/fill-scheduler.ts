export interface FillSchedulerDocument {
  readonly readyState: DocumentReadyState;
  readonly addEventListener: (
    type: "DOMContentLoaded",
    listener: EventListener,
    options?: AddEventListenerOptions
  ) => void;
  readonly removeEventListener: (
    type: "DOMContentLoaded",
    listener: EventListener
  ) => void;
}

export interface FillSchedulerOptions {
  readonly deferWhenReady?: boolean;
}

export interface FillScheduler {
  readonly cancel: () => void;
  readonly schedule: () => void;
}

export const createFillScheduler = (
  document: FillSchedulerDocument,
  fill: () => void,
  options: FillSchedulerOptions = {}
): FillScheduler => {
  const deferWhenReady = options.deferWhenReady ?? true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const defer = (): void => {
    timer = setTimeout(() => {
      timer = undefined;
      fill();
    }, 0);
  };

  const onReady = (): void => {
    defer();
  };

  return {
    cancel: () => {
      document.removeEventListener("DOMContentLoaded", onReady);
      clearTimeout(timer);
      timer = undefined;
    },
    schedule: () => {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", onReady, { once: true });
      } else if (deferWhenReady) {
        defer();
      } else {
        fill();
      }
    },
  };
};
