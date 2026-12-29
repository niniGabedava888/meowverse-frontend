<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { applyToRequest } from "@/api/applications";
import { getBrowseRequest } from "@/api/browse";
import { HttpError } from "@/api/http";
import { getMySitterProfile } from "@/api/sitterProfile";
import ApplicationStatusBadge from "@/components/ApplicationStatusBadge.vue";
import CatAvatar from "@/components/CatAvatar.vue";
import OfferForm from "@/components/OfferForm.vue";
import { countDays } from "@/lib/dates";
import { catDetails, formatDateRange, formatPrice, plural } from "@/lib/format";
import { timeWindowsLabel } from "@/lib/requestForm";
import { cardClass, primaryButton, secondaryButton } from "@/lib/ui";
import type { OfferInput } from "@/types/application";
import type { BrowseRequestDetail } from "@/types/browse";
import type { SitterProfile } from "@/types/sitterProfile";

const route = useRoute();
const router = useRouter();

const request = ref<BrowseRequestDetail | null>(null);
const isLoading = ref(true);
const notAvailable = ref(false);
const errorMessage = ref("");

// Applying needs a sitter profile. `undefined` means "not loaded yet", null means "has none".
const sitterProfile = ref<SitterProfile | null | undefined>(undefined);
const showApplyForm = ref(false);
const isApplying = ref(false);
const applyError = ref("");

const days = computed(() =>
  request.value ? countDays(request.value.startDate, request.value.endDate) : 0,
);
const total = computed(() =>
  request.value ? days.value * request.value.pricePerDay : 0,
);

async function loadRequest() {
  request.value = await getBrowseRequest(Number(route.params.id));
}

async function apply(input: OfferInput) {
  if (!request.value) return;
  applyError.value = "";
  isApplying.value = true;
  try {
    const created = await applyToRequest(request.value.id, input);
    await router.push({ name: "application", params: { id: created.id } });
  } catch (error) {
    applyError.value =
      error instanceof Error ? error.message : "Something went wrong";
    // 409 = already applied, or no longer open. Reload so the page shows the real situation.
    if (error instanceof HttpError && error.status === 409) {
      showApplyForm.value = false;
      await loadRequest().catch(() => (notAvailable.value = true));
    }
  } finally {
    isApplying.value = false;
  }
}

onMounted(async () => {
  getMySitterProfile()
    .then((profile) => (sitterProfile.value = profile))
    .catch(() => (sitterProfile.value = undefined));
  try {
    await loadRequest();
  } catch (error) {
    // The API answers 404 for closed, cancelled and unknown requests alike.
    if (error instanceof HttpError && error.status === 404)
      notAvailable.value = true;
    else
      errorMessage.value =
        error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
});

const careNotes = computed(() => {
  const cat = request.value?.cat;
  if (!cat) return [];
  return [
    { label: "Personality", text: cat.temperament },
    { label: "About", text: cat.description },
    { label: "Feeding", text: cat.feedingInstructions },
  ].filter((note) => note.text);
});
</script>

<template>
  <section class="mx-auto max-w-4xl">
    <RouterLink
      :to="{ name: 'browse' }"
      class="text-sm font-semibold text-[#4f6b4e] underline"
      >Back to all requests</RouterLink
    >

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading...</p>

    <div v-else-if="notAvailable" :class="[cardClass, 'mt-8 p-8 text-center']">
      <p class="text-xl font-bold">This request is no longer available</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        It may have been filled, cancelled or already ended.
      </p>
      <RouterLink :to="{ name: 'browse' }" :class="[primaryButton, 'mt-5']"
        >See other requests</RouterLink
      >
    </div>

    <p
      v-else-if="errorMessage"
      class="mt-8 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <div v-else-if="request" class="mt-5 grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div class="space-y-6">
        <div :class="[cardClass, 'overflow-hidden']">
          <div class="aspect-[16/9] w-full bg-[#e4ecdf]">
            <CatAvatar
              :photo-url="request.cat.photoUrl"
              :name="request.cat.name"
            />
          </div>
          <div class="p-6">
            <h1 class="text-3xl font-bold">{{ request.cat.name }}</h1>
            <p v-if="catDetails(request.cat)" class="mt-1 text-[#5b6b57]">
              {{ catDetails(request.cat) }}
            </p>

            <dl v-if="careNotes.length" class="mt-5 space-y-4">
              <div v-for="note in careNotes" :key="note.label">
                <dt class="text-sm font-semibold text-[#4f6b4e]">
                  {{ note.label }}
                </dt>
                <dd class="mt-1 whitespace-pre-line">{{ note.text }}</dd>
              </div>
            </dl>
          </div>
        </div>

        <p class="rounded-2xl bg-[#e4ecdf] px-5 py-4 text-sm text-[#3f5a3e]">
          The exact address, access notes and the cat's medication and vet
          details are shared with the sitter the owner accepts.
        </p>

        <div v-if="showApplyForm" :class="[cardClass, 'space-y-4 p-6']">
          <h2 class="text-xl font-bold">Your offer</h2>
          <p class="text-sm text-[#5b6b57]">
            It starts from what the owner asks. Change the price or the visits
            if you would like something different; the owner can accept or
            answer with their own.
          </p>
          <OfferForm
            :initial-price="request.pricePerDay"
            :initial-visits="request.visitsPerDay"
            :days="days"
            :asking-price="request.pricePerDay"
            submit-label="Send application"
            busy-label="Sending..."
            :busy="isApplying"
            :error-message="applyError"
            message-label="Say hello (optional)"
            message-placeholder="Tell the owner why you would be a good fit"
            cancellable
            @submit="apply"
            @cancel="showApplyForm = false"
          />
        </div>
      </div>

      <aside :class="[cardClass, 'h-fit space-y-4 p-6']">
        <div>
          <p class="text-sm font-semibold text-[#4f6b4e]">When</p>
          <p class="mt-1 text-lg font-bold">
            {{ formatDateRange(request.startDate, request.endDate) }}
          </p>
          <p class="text-sm text-[#5b6b57]">
            {{ plural(days, "day") }} ·
            {{ plural(request.visitsPerDay, "visit") }} a day
          </p>
          <p class="text-sm text-[#5b6b57]">
            Visits: {{ timeWindowsLabel(request.timeWindows).toLowerCase() }}
          </p>
        </div>
        <div>
          <p class="text-sm font-semibold text-[#4f6b4e]">Where</p>
          <p class="mt-1 text-lg font-bold">{{ request.city }}</p>
        </div>
        <div>
          <p class="text-sm font-semibold text-[#4f6b4e]">The owner offers</p>
          <p class="mt-1 text-lg font-bold">
            {{ formatPrice(request.pricePerDay) }} a day
          </p>
          <p class="text-sm text-[#5b6b57]">
            {{ formatPrice(total) }} in total
          </p>
        </div>
        <div>
          <p class="text-sm font-semibold text-[#4f6b4e]">Posted by</p>
          <p class="mt-1 text-lg font-bold">{{ request.owner.name }}</p>
        </div>

        <div v-if="request.myApplication" class="space-y-3">
          <p class="flex items-center gap-2 text-sm font-semibold">
            You applied
            <ApplicationStatusBadge :status="request.myApplication.status" />
          </p>
          <RouterLink
            :to="{ name: 'application', params: { id: request.myApplication.id } }"
            :class="[primaryButton, 'w-full']"
            >Open your application</RouterLink
          >
        </div>
        <div v-else-if="sitterProfile === null" class="space-y-3">
          <p class="text-sm text-[#5b6b57]">
            Create a sitter profile first, so owners know who is applying.
          </p>
          <RouterLink
            :to="{ name: 'sitter-profile' }"
            :class="[secondaryButton, 'w-full']"
            >Create sitter profile</RouterLink
          >
        </div>
        <button
          v-else-if="!showApplyForm"
          type="button"
          :class="[primaryButton, 'w-full']"
          :disabled="sitterProfile === undefined"
          @click="showApplyForm = true"
        >
          Apply
        </button>
      </aside>
    </div>
  </section>
</template>
