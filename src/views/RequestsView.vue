<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
  cancelSittingRequest,
  listMySittingRequests,
} from "@/api/sittingRequests";
import CatAvatar from "@/components/CatAvatar.vue";
import { countDays } from "@/lib/dates";
import { formatDateRange, formatPrice, plural } from "@/lib/format";
import { timeWindowsLabel } from "@/lib/requestForm";
import {
  cardClass,
  dangerButton,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";
import type {
  SittingRequest,
  SittingRequestStatus,
} from "@/types/sittingRequest";

const requests = ref<SittingRequest[]>([]);
const isLoading = ref(true);
const errorMessage = ref("");
const confirmingId = ref<number | null>(null);
const cancellingId = ref<number | null>(null);

const statusStyle: Record<
  SittingRequestStatus,
  { label: string; classes: string }
> = {
  OPEN: { label: "Open", classes: "bg-[#e4ecdf] text-[#3f5a3e]" },
  MATCHED: { label: "Sitter found", classes: "bg-[#f9e3c8] text-[#8a4410]" },
  COMPLETED: { label: "Completed", classes: "bg-[#e8e3d6] text-[#5b6b57]" },
  CANCELLED: { label: "Cancelled", classes: "bg-[#efe3dc] text-[#8a5a44]" },
};

onMounted(async () => {
  try {
    requests.value = await listMySittingRequests();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
});

async function cancel(request: SittingRequest) {
  errorMessage.value = "";
  cancellingId.value = request.id;
  try {
    const updated = await cancelSittingRequest(request.id);
    requests.value = requests.value.map((r) =>
      r.id === updated.id ? updated : r,
    );
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    cancellingId.value = null;
    confirmingId.value = null;
  }
}
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-bold">My requests</h1>
      <RouterLink :to="{ name: 'request-new' }" :class="primaryButton"
        >New request</RouterLink
      >
    </div>

    <p
      v-if="errorMessage"
      class="mt-5 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading your requests...</p>

    <div
      v-else-if="requests.length === 0"
      :class="[cardClass, 'mt-8 p-8 text-center']"
    >
      <p class="text-xl font-bold">No requests yet</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        Going away? Tell sitters which days you need and what you can offer, and
        they will get in touch.
      </p>
      <RouterLink :to="{ name: 'request-new' }" :class="[primaryButton, 'mt-5']"
        >Ask for a sitter</RouterLink
      >
    </div>

    <ul v-else class="mt-8 space-y-4">
      <li
        v-for="request in requests"
        :key="request.id"
        :class="[
          cardClass,
          'flex flex-col gap-4 p-5 sm:flex-row sm:items-center',
        ]"
      >
        <div class="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
          <CatAvatar
            :photo-url="request.cat.photoUrl"
            :name="request.cat.name"
          />
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-bold">{{ request.cat.name }}</h2>
            <span
              :class="[
                'rounded-full px-3 py-1 text-xs font-semibold',
                statusStyle[request.status].classes,
              ]"
            >
              {{ statusStyle[request.status].label }}
            </span>
          </div>
          <p class="mt-1 text-[#3d2b1f]">
            {{ formatDateRange(request.startDate, request.endDate) }}
            <span class="text-[#5b6b57]"
              >({{
                plural(countDays(request.startDate, request.endDate), "day")
              }})</span
            >
          </p>
          <p class="mt-1 text-sm text-[#5b6b57]">
            {{ request.city }} · {{ plural(request.visitsPerDay, "visit") }} a
            day · {{ formatPrice(request.pricePerDay) }} a day ·
            {{ timeWindowsLabel(request.timeWindows) }}
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:items-end">
          <RouterLink
            v-if="request.status === 'OPEN' || request.status === 'MATCHED'"
            :to="{ name: 'request-applications', params: { id: request.id } }"
            :class="request.pendingApplications > 0 ? primaryButton : secondaryButton"
          >
            {{
              request.pendingApplications > 0
                ? `${plural(request.pendingApplications, "applicant")} waiting`
                : "Applicants"
            }}
          </RouterLink>
          <RouterLink
            v-if="request.status === 'MATCHED'"
            :to="{ name: 'request-edit', params: { id: request.id } }"
            :class="secondaryButton"
            >Edit address &amp; notes</RouterLink
          >
          <div v-if="request.status === 'OPEN'" class="flex gap-2">
            <RouterLink
              :to="{ name: 'request-edit', params: { id: request.id } }"
              :class="secondaryButton"
              >Edit</RouterLink
            >
            <button
              v-if="confirmingId !== request.id"
              type="button"
              :class="dangerButton"
              @click="confirmingId = request.id"
            >
              Cancel request
            </button>
            <template v-else>
              <button
                type="button"
                :class="dangerButton"
                :disabled="cancellingId === request.id"
                @click="cancel(request)"
              >
                {{
                  cancellingId === request.id ? "Cancelling..." : "Yes, cancel"
                }}
              </button>
              <button
                type="button"
                :class="secondaryButton"
                @click="confirmingId = null"
              >
                Keep
              </button>
            </template>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>
