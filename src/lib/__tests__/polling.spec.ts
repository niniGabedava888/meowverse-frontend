import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPoller } from "../polling";

describe("createPoller", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("runs the task every interval until stopped", async () => {
    const task = vi.fn().mockResolvedValue(undefined);
    const poller = createPoller(task, 1000, { isVisible: () => true });

    poller.start();
    expect(task).not.toHaveBeenCalled(); // the page loads its own data first
    await vi.advanceTimersByTimeAsync(1000);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(task).toHaveBeenCalledTimes(3);

    poller.stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(task).toHaveBeenCalledTimes(3);
  });

  it("waits for a slow task instead of piling up overlapping calls", async () => {
    let finish: () => void = () => {};
    const task = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const poller = createPoller(task, 1000, { isVisible: () => true });

    poller.start();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(task).toHaveBeenCalledTimes(1); // still waiting for the first one

    finish();
    await vi.advanceTimersByTimeAsync(1000);
    expect(task).toHaveBeenCalledTimes(2);
    poller.stop();
  });

  it("skips ticks while the tab is hidden and refreshes at once when it comes back", async () => {
    let visible = false;
    const task = vi.fn().mockResolvedValue(undefined);
    const poller = createPoller(task, 1000, { isVisible: () => visible });

    poller.start();
    await vi.advanceTimersByTimeAsync(5000);
    expect(task).not.toHaveBeenCalled();

    visible = true;
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(task).toHaveBeenCalledTimes(1); // no waiting for the next tick
    poller.stop();
  });

  it("can be started again after stopping, and starting twice does not double the rate", async () => {
    const task = vi.fn().mockResolvedValue(undefined);
    const poller = createPoller(task, 1000, { isVisible: () => true });

    poller.start();
    poller.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(task).toHaveBeenCalledTimes(1);

    poller.stop();
    poller.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(task).toHaveBeenCalledTimes(2);
    poller.stop();
  });
});
