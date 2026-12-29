import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listNotifications, markApplicationNotificationsRead } from "@/api/notifications";
import { useNotificationStore } from "../notification-store";

vi.mock("@/api/notifications", () => ({
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markApplicationNotificationsRead: vi.fn(),
}));

describe("notification store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
  });

  it("keeps the last list when a refresh fails", async () => {
    const store = useNotificationStore();
    vi.mocked(listNotifications).mockResolvedValueOnce({ unread: 2, items: [] });
    await store.refresh();
    vi.mocked(listNotifications).mockRejectedValueOnce(new Error("offline"));
    await store.refresh();
    expect(store.unread).toBe(2);
  });

  it("refreshes the count after marking an application as read", async () => {
    const store = useNotificationStore();
    vi.mocked(markApplicationNotificationsRead).mockResolvedValue(undefined);
    vi.mocked(listNotifications).mockResolvedValue({ unread: 0, items: [] });
    await store.markApplicationRead(4);
    expect(markApplicationNotificationsRead).toHaveBeenCalledWith(4);
    expect(listNotifications).toHaveBeenCalled();
  });
});
