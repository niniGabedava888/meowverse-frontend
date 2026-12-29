<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { listApplicationsForRequest } from "@/api/applications";
import { HttpError } from "@/api/http";
import { getSittingRequest } from "@/api/sittingRequests";
import ApplicationStatusBadge from "@/components/ApplicationStatusBadge.vue";
import { countDays } from "@/lib/dates";
import { formatDateRange, formatPrice, plural } from "@/lib/format";
import { comparedToAsking, counterpartName, statusMessage } from "@/lib/negotiation";
import { usePolling } from "@/lib/polling";
import { cardClass, primaryButton } from "@/lib/ui";
import type { Application } from "@/types/application";
import type { SittingRequest } from "@/types/sittingRequest";

const route = useRoute();
const requestId = computed(() => Number(route.params.id));

const request = ref<SittingRequest | null>(null);
const applications = ref<Application[]>([]);
const isLoading = ref(true);
const notFound = ref(false);
const errorMessage = ref("");

async function load() {
  try {
    const [req, apps] = await Promise.all([
      getSittingRequest(requestId.value),
      listApplicationsForRequest(requestId.value),
    ]);
    request.value = req;
    applications.value = apps;
    errorMessage.value = "";
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound.value = true;
    else if (isLoading.value) {
      errorMessage.value = error instanceof Error ? error.message : "Something went wrong";
    }
  }
}

onMounted(async () => {
  await load();
  isLoading.value = false;
});
usePolling(load);

const days = computed(() =>
  request.value ? countDays(request.value.startDate, request.value.endDate) : 0,
);
</script>

<template>
  <section class="mx-auto max-w-4xl">
    <RouterLink :to="{ name: 'requests' }" class="text-sm font-semibold text-[#4f6b4e] underline"
      >Back to my requests</RouterLink
    >

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading...</p>

    <div v-else-if="notFound" :class="[cardClass, 'mt-8 p-8 text-center']">
      <p class="text-xl font-bold">This request does not exist</p>
      <RouterLink :to="{ name: 'requests' }" :class="[primaryButton, 'mt-5']"
        >My requests</RouterLink
      >
    </div>

    <p
      v-else-if="errorMessage"
      class="mt-8 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <template v-else-if="request">
      <h1 class="mt-3 text-3xl font-bold">Sitters for {{ request.cat.name }}</h1>
      <p class="mt-1 text-[#5b6b57]">
        {{ formatDateRange(request.startDate, request.endDate) }} ({{ plural(days, "day") }}) ·
        {{ request.city }} · you ask
        {{ formatPrice(request.pricePerDay) }} a day
      </p>
      <p
        v-if="request.status === 'MATCHED'"
        class="mt-4 rounded-2xl bg-[#e4ecdf] px-5 py-4 text-sm font-semibold text-[#3f5a3e]"
      >
        You found a sitter for this request.
      </p>
      <p
        v-else-if="request.status === 'CANCELLED'"
        class="mt-4 rounded-2xl bg-[#efe3dc] px-5 py-4 text-sm text-[#8a5a44]"
      >
        This request was cancelled.
      </p>

      <div
        v-if="applications.length === 0"
        :class="[cardClass, 'mt-8 p-8 text-center']"
      >
        <p class="text-xl font-bold">No sitters have applied yet</p>
        <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
          This page updates by itself when someone applies.
        </p>
      </div>

      <ul v-else class="mt-6 space-y-3">
        <li v-for="app in applications" :key="app.id">
          <RouterLink
            :to="{ name: 'application', params: { id: app.id } }"
            :class="[cardClass, 'block p-5 transition hover:border-[#b8631d]']"
          >
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-lg font-bold">{{ counterpartName(app) }}</h2>
              <ApplicationStatusBadge :status="app.status" />
              <span
                v-if="app.status === 'PENDING' && app.turn === 'OWNER'"
                class="rounded-full bg-[#b8631d] px-3 py-1 text-xs font-semibold text-white"
                >Your move</span
              >
            </div>
            <p class="mt-1 text-sm text-[#5b6b57]">
              <template v-if="app.sitter.experienceInYears !== null"
                >{{ plural(app.sitter.experienceInYears, "year") }} of experience</template
              >
              <template v-if="app.sitter.city"> · {{ app.sitter.city }}</template>
            </p>
            <p v-if="app.sitter.bio" class="mt-2 line-clamp-2 text-sm">{{ app.sitter.bio }}</p>
            <p class="mt-3 font-semibold">
              {{ formatPrice(app.currentOffer.pricePerDay) }} a day ·
              {{ plural(app.currentOffer.visitsPerDay, "visit") }} a day
              <span class="font-normal text-[#5b6b57]">
                · {{ comparedToAsking(app.currentOffer.pricePerDay, request.pricePerDay) }}
              </span>
            </p>
            <p class="mt-1 text-sm text-[#5b6b57]">{{ statusMessage(app) }}</p>
          </RouterLink>
        </li>
      </ul>
    </template>
  </section>
</template>
