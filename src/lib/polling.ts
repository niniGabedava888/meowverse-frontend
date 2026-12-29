import { onBeforeUnmount, onMounted } from "vue";

export interface Poller {
  start(): void;
  stop(): void;
}

interface PollerOptions {
  /** Defaults to "the tab is visible". Hidden tabs do not need fresh data. */
  isVisible?: () => boolean;
}

/**
 * Calls `task` again and again, `intervalMs` after the previous call FINISHED. Waiting for the
 * previous call (instead of a fixed `setInterval`) means a slow server never gets a pile of
 * overlapping requests. Ticks are skipped while the tab is hidden, and the first time it comes
 * back into view the task runs straight away.
 *
 * `task` must handle its own errors: a failed refresh should not stop the polling.
 */
export function createPoller(
  task: () => Promise<void>,
  intervalMs: number,
  { isVisible = () => document.visibilityState !== "hidden" }: PollerOptions = {},
): Poller {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let wasHidden = false;

  const schedule = () => {
    if (!running) return;
    timer = setTimeout(tick, intervalMs);
  };

  async function tick() {
    timer = null;
    if (!running) return;
    if (!isVisible()) {
      wasHidden = true;
    } else {
      wasHidden = false;
      await task();
    }
    schedule();
  }

  const onVisibilityChange = () => {
    if (running && wasHidden && isVisible()) {
      if (timer) clearTimeout(timer);
      void tick();
    }
  };

  return {
    start() {
      if (running) return;
      running = true;
      document.addEventListener("visibilitychange", onVisibilityChange);
      schedule();
    },
    stop() {
      running = false;
      if (timer) clearTimeout(timer);
      timer = null;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}

/** Keeps a page fresh while it is open. Starts when mounted, stops when the page is left. */
export function usePolling(task: () => Promise<void>, intervalMs = 15_000) {
  const poller = createPoller(task, intervalMs);
  onMounted(() => poller.start());
  onBeforeUnmount(() => poller.stop());
  return poller;
}
