<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth-store";

const auth = useAuthStore();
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
        class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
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

        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-full bg-[#6b8a69] text-sm font-semibold text-white"
              aria-hidden="true"
            >
              {{ initial }}
            </span>
            <span class="hidden text-sm font-semibold sm:block">
              {{ auth.user?.name }} {{ auth.user?.surname }}
            </span>
          </div>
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
      <RouterView />
    </main>
  </div>
</template>
