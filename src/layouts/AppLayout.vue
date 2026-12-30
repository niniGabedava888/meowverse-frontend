<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import NotificationBell from "@/components/NotificationBell.vue";
import { useAuthStore } from "@/stores/auth-store";

const auth = useAuthStore();

const links = [
  { name: "cats", label: "My cats" },
  { name: "requests", label: "My requests" },
  { name: "browse", label: "Browse requests" },
  { name: "applications", label: "My applications" },
  { name: "sitter-profile", label: "Sitter profile" },
];
const router = useRouter();

const initial = computed(() => auth.user?.name.charAt(0).toUpperCase() ?? "?");

async function onLogout() {
  await auth.logout();
  await router.push({ name: "login" });
}
</script>

<template>
  <div class="min-h-screen bg-[#f6efe0] text-[#3d2b1f]">
    <header
      class="sticky top-0 z-10 border-b border-[#c3d1bc] bg-[#fffdf8]/90 backdrop-blur"
    >
      <div
        class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6"
      >
        <RouterLink
          to="/"
          class="flex items-center gap-2 text-lg font-bold tracking-wide text-[#b8631d]"
        >
          <svg viewBox="0 0 32 32" class="h-7 w-7" aria-hidden="true">
            <polygon points="5,14 7,3 15,9" fill="#dc8a3c" />
            <polygon points="27,14 25,3 17,9" fill="#dc8a3c" />
            <circle cx="16" cy="18" r="11" fill="#dc8a3c" />
            <circle cx="12" cy="17" r="1.6" fill="#3b2a1c" />
            <circle cx="20" cy="17" r="1.6" fill="#3b2a1c" />
            <path d="M14.5 21 H17.5 L16 23 Z" fill="#e0788d" />
          </svg>
          MeowVerse
        </RouterLink>

        <nav
          class="order-3 flex w-full gap-1 sm:order-none sm:w-auto sm:flex-1"
          aria-label="Main"
        >
          <RouterLink
            v-for="link in links"
            :key="link.name"
            :to="{ name: link.name }"
            class="rounded-lg px-3 py-2 text-sm font-semibold text-[#4f6b4e] transition hover:bg-[#e4ecdf]"
            active-class="bg-[#e4ecdf] text-[#3f5a3e]"
          >
            {{ link.label }}
          </RouterLink>
        </nav>

        <div class="flex items-center gap-3">
          <NotificationBell />
          <RouterLink
            :to="{ name: 'account' }"
            class="flex items-center gap-2 rounded-lg transition hover:opacity-80"
            aria-label="My account"
          >
            <span
              class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6b8a69] text-sm font-semibold text-white"
              aria-hidden="true"
            >
              {{ initial }}
            </span>
            <span class="hidden text-sm font-semibold sm:block">
              {{ auth.user?.name }} {{ auth.user?.surname }}
            </span>
          </RouterLink>
          <button
            type="button"
            class="rounded-lg border border-[#c3d1bc] px-3 py-1.5 text-sm font-semibold text-[#4f6b4e] transition hover:bg-[#e4ecdf]"
            @click="onLogout"
          >
            Log out
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <!-- Keyed by path, so /applications/1 -> /applications/2 loads the new one. -->
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>
