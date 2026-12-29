<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { listMyApplications } from "@/api/applications";
import ApplicationStatusBadge from "@/components/ApplicationStatusBadge.vue";
import CatAvatar from "@/components/CatAvatar.vue";
import { countDays } from "@/lib/dates";
import { formatDateRange, formatPrice, plural } from "@/lib/format";
import { offerAuthorLabel, statusMessage } from "@/lib/negotiation";
import { usePolling } from "@/lib/polling";
import { cardClass, primaryButton } from "@/lib/ui";
import type { Application } from "@/types/application";

const applications = ref<Application[]>([]);
const isLoading = ref(true);
const errorMessage = ref("");

async function load() {
  try {
    applications.value = await listMyApplications();
    errorMessage.value = "";
  } catch (error) {
    // Keep the list we have on a failed background refresh; only the first load shows an error.
    if (isLoading.value) {
      errorMessage.value = error instanceof Error ? error.message : "Something went wrong";
    }
  }
}

onMounted(async () => {
  await load();
  isLoading.value = false;
});
usePolling(load);

// What needs the sitter's attention comes first.
const groups = computed(() => [
  {
    title: "Needs your answer",
    items: applications.value.filter((a) => a.status === "PENDING" && a.turn === "SITTER"),
  },
  {
    title: "Waiting for the owner",
    items: applications.value.filter((a) => a.status === "PENDING" && a.turn !== "SITTER"),
  },
  { title: "Finished", items: applications.value.filter((a) => a.status !== "PENDING") },
]);
</script>

<template>
  <section>
    <h1 class="text-3xl font-bold">My applications</h1>

    <p
      v-if="errorMessage"
      class="mt-5 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading your applications...</p>

    <div
      v-else-if="applications.length === 0 && !errorMessage"
      :class="[cardClass, 'mt-8 p-8 text-center']"
    >
      <p class="text-xl font-bold">You have not applied yet</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        Find a cat who needs a sitter and send the owner your offer.
      </p>
      <RouterLink :to="{ name: 'browse' }" :class="[primaryButton, 'mt-5']"
        >Browse requests</RouterLink
      >
    </div>

    <template v-else>
      <div v-for="group in groups" :key="group.title">
        <template v-if="group.items.length">
          <h2 class="mt-8 text-lg font-bold">
            {{ group.title }}
            <span class="text-base font-semibold text-[#5b6b57]">({{ group.items.length }})</span>
          </h2>
          <ul class="mt-3 space-y-3">
            <li v-for="app in group.items" :key="app.id">
              <RouterLink
                :to="{ name: 'application', params: { id: app.id } }"
                :class="[
                  cardClass,
                  'flex flex-col gap-4 p-5 transition hover:border-[#b8631d] sm:flex-row sm:items-center',
                ]"
              >
                <div class="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                  <CatAvatar :photo-url="app.request.cat.photoUrl" :name="app.request.cat.name" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-lg font-bold">{{ app.request.cat.name }}</h3>
                    <ApplicationStatusBadge :status="app.status" />
                  </div>
                  <p>
                    {{ formatDateRange(app.request.startDate, app.request.endDate) }}
                    <span class="text-[#5b6b57]"
                      >({{ plural(countDays(app.request.startDate, app.request.endDate), "day") }}) ·
                      {{ app.request.city }}</span
                    >
                  </p>
                  <p class="mt-1 text-sm text-[#5b6b57]">
                    {{ offerAuthorLabel(app.currentOffer.by, "SITTER", app.owner.name) }}:
                    {{ formatPrice(app.currentOffer.pricePerDay) }} a day ·
                    {{ plural(app.currentOffer.visitsPerDay, "visit") }} a day
                  </p>
                  <p class="mt-1 text-sm">{{ statusMessage(app) }}</p>
                </div>
              </RouterLink>
            </li>
          </ul>
        </template>
      </div>
    </template>
  </section>
</template>
