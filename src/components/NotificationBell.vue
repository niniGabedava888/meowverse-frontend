<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { formatDateTime } from "@/lib/format";
import { notificationText } from "@/lib/notifications";
import { usePolling } from "@/lib/polling";
import { useNotificationStore } from "@/stores/notification-store";
import type { Notification } from "@/types/notification";

const store = useNotificationStore();
const route = useRoute();
const isOpen = ref(false);
const root = ref<HTMLElement | null>(null);

function open(notification: Notification) {
  isOpen.value = false;
  if (!notification.read) void store.markRead(notification.id);
}

function closeOnOutsideClick(event: MouseEvent) {
  if (!root.value?.contains(event.target as Node)) isOpen.value = false;
}

onMounted(() => {
  void store.refresh();
  document.addEventListener("click", closeOnOutsideClick);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", closeOnOutsideClick);
  store.reset();
});
usePolling(store.refresh);
watch(
  () => route.fullPath,
  () => (isOpen.value = false),
);
</script>

<template>
  <div ref="root" class="relative" @keydown.esc="isOpen = false">
    <button
      type="button"
      class="relative flex h-9 w-9 items-center justify-center rounded-full text-[#4f6b4e] transition hover:bg-[#e4ecdf]"
      :aria-label="store.unread ? `Notifications, ${store.unread} unread` : 'Notifications'"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8Z" stroke-linejoin="round" />
        <path d="M10 20a2 2 0 0 0 4 0" stroke-linecap="round" />
      </svg>
      <span
        v-if="store.unread"
        data-testid="unread"
        class="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b8631d] px-1 text-xs font-bold text-white"
      >
        {{ store.unread > 9 ? "9+" : store.unread }}
      </span>
    </button>

    <div
      v-if="isOpen"
      class="absolute right-0 z-20 mt-2 w-80 max-w-[85vw] overflow-hidden rounded-2xl border border-[#c3d1bc] bg-[#fffdf8] shadow-lg"
    >
      <p class="border-b border-[#c3d1bc] px-4 py-3 font-bold">Notifications</p>
      <p v-if="store.items.length === 0" class="px-4 py-6 text-center text-sm text-[#5b6b57]">
        Nothing yet.
      </p>
      <ul v-else class="max-h-96 divide-y divide-[#e4ecdf] overflow-y-auto">
        <li v-for="item in store.items" :key="item.id">
          <RouterLink
            :to="{ name: 'application', params: { id: item.applicationId } }"
            :class="['block px-4 py-3 text-sm hover:bg-[#e4ecdf]', item.read ? 'text-[#5b6b57]' : 'bg-[#fdf1e2] font-semibold']"
            @click="open(item)"
          >
            {{ notificationText(item) }}
            <span class="mt-1 block text-xs font-normal text-[#5b6b57]">
              {{ formatDateTime(item.createdAt) }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>
