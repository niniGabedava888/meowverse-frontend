import { ref } from "vue";
import { defineStore } from "pinia";
import {
  listNotifications,
  markApplicationNotificationsRead,
  markNotificationRead,
} from "@/api/notifications";
import type { Notification } from "@/types/notification";

/**
 * Shared so that the bell and the pages agree on what is unread. Failures are swallowed on
 * purpose: notifications are a side feature and must never break the page someone is using.
 */
export const useNotificationStore = defineStore("notifications", () => {
  const items = ref<Notification[]>([]);
  const unread = ref(0);

  async function refresh() {
    try {
      const list = await listNotifications();
      items.value = list.items;
      unread.value = list.unread;
    } catch {
      // Keep what we have; the next poll tries again.
    }
  }

  async function markRead(id: number) {
    await markNotificationRead(id).catch(() => {});
    await refresh();
  }

  async function markApplicationRead(applicationId: number) {
    await markApplicationNotificationsRead(applicationId).catch(() => {});
    await refresh();
  }

  /** Called when the header goes away (logout), so the next user never sees these. */
  function reset() {
    items.value = [];
    unread.value = 0;
  }

  return { items, unread, refresh, markRead, markApplicationRead, reset };
});
