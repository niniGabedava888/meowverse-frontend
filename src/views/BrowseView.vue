<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { browseRequests } from "@/api/browse";
import { getMySitterProfile } from "@/api/sitterProfile";
import ApplicationStatusBadge from "@/components/ApplicationStatusBadge.vue";
import CatAvatar from "@/components/CatAvatar.vue";
import FormField from "@/components/FormField.vue";
import { countDays } from "@/lib/dates";
import {
  filtersFromQuery,
  filtersToQuery,
  hasActiveFilters,
  toSearchParams,
  validateFilters,
} from "@/lib/browseFilters";
import { catDetails, formatDateRange, formatPrice, plural } from "@/lib/format";
import { timeWindowsLabel } from "@/lib/requestForm";
import {
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";
import type { BrowseRequest, Page } from "@/types/browse";

const route = useRoute();
const router = useRouter();

// The page URL is the source of truth: a filtered list can be bookmarked, shared and used with
// the Back button. The form below is only a draft until "Search" is pressed.
const applied = computed(() => filtersFromQuery(route.query));
const draft = reactive({ ...applied.value.filters });
const filterErrors = ref<ReturnType<typeof validateFilters>>({});

const result = ref<Page<BrowseRequest> | null>(null);
const isLoading = ref(true);
const errorMessage = ref("");
const hasSitterProfile = ref(true);

async function load() {
  isLoading.value = true;
  errorMessage.value = "";
  try {
    const query = filtersToQuery(applied.value.filters, applied.value.page);
    // The API wants the page always, the URL only when it is not the first.
    const search = toSearchParams({
      ...query,
      page: String(applied.value.page),
    });
    result.value = await browseRequests(search);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
}

watch(
  () => route.query,
  () => {
    Object.assign(draft, applied.value.filters);
    void load();
  },
  { immediate: true },
);

onMounted(async () => {
  try {
    hasSitterProfile.value = (await getMySitterProfile()) !== null;
  } catch {
    // Not important enough to block browsing; the banner just stays hidden.
  }
});

function search() {
  filterErrors.value = validateFilters(draft);
  if (Object.keys(filterErrors.value).length > 0) return;
  void router.push({ query: filtersToQuery(draft) });
}

function clearFilters() {
  filterErrors.value = {};
  void router.push({ query: {} });
}

function goToPage(page: number) {
  void router.push({ query: filtersToQuery(applied.value.filters, page) });
}
</script>

<template>
  <section>
    <h1 class="text-3xl font-bold">Browse requests</h1>
    <p class="mt-2 text-[#5b6b57]">
      Owners looking for someone to visit their cat while they are away.
    </p>

    <div
      v-if="!hasSitterProfile"
      class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8c9a4] bg-[#fbf0e0] px-5 py-4"
    >
      <p class="text-sm text-[#6b3f12]">
        Create your sitter profile first, so owners know who you are when you
        apply.
      </p>
      <RouterLink :to="{ name: 'sitter-profile' }" :class="secondaryButton"
        >Create profile</RouterLink
      >
    </div>

    <form
      :class="[
        cardClass,
        'mt-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-start',
      ]"
      novalidate
      @submit.prevent="search"
    >
      <FormField label="City" for="f-city">
        <input
          id="f-city"
          v-model="draft.city"
          type="text"
          placeholder="Tbilisi"
          :class="inputClass"
        />
      </FormField>
      <FormField label="Free from" for="f-from" :error="filterErrors.from">
        <input
          id="f-from"
          v-model="draft.from"
          type="date"
          :class="inputClass"
        />
      </FormField>
      <FormField label="Free until" for="f-to" :error="filterErrors.to">
        <input
          id="f-to"
          v-model="draft.to"
          type="date"
          :min="draft.from || undefined"
          :class="inputClass"
        />
      </FormField>
      <FormField
        label="Offer from (₾/day)"
        for="f-price"
        :error="filterErrors.minPrice"
      >
        <input
          id="f-price"
          v-model="draft.minPrice"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          :class="inputClass"
        />
      </FormField>
      <div class="flex items-end gap-2 lg:mt-[1.85rem]">
        <button type="submit" :class="primaryButton">Search</button>
        <button
          v-if="hasActiveFilters(applied.filters)"
          type="button"
          :class="secondaryButton"
          @click="clearFilters"
        >
          Clear
        </button>
      </div>
    </form>

    <p
      v-if="errorMessage"
      class="mt-5 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Looking for requests...</p>

    <template v-else-if="result">
      <div
        v-if="result.items.length === 0"
        :class="[cardClass, 'mt-8 p-8 text-center']"
      >
        <p class="text-xl font-bold">No requests found</p>
        <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
          {{
            hasActiveFilters(applied.filters)
              ? "Try a wider city or date range."
              : "There are no open requests right now. Check back soon."
          }}
        </p>
        <button
          v-if="hasActiveFilters(applied.filters)"
          type="button"
          :class="[secondaryButton, 'mt-5']"
          @click="clearFilters"
        >
          Clear filters
        </button>
      </div>

      <template v-else>
        <p class="mt-6 text-sm text-[#5b6b57]">
          {{ plural(result.total, "request") }} found
        </p>

        <ul class="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="request in result.items" :key="request.id">
            <RouterLink
              :to="{ name: 'browse-detail', params: { id: request.id } }"
              :class="[
                cardClass,
                'block h-full overflow-hidden transition hover:border-[#b8631d]',
              ]"
            >
              <div class="aspect-[4/3] w-full bg-[#e4ecdf]">
                <CatAvatar
                  :photo-url="request.cat.photoUrl"
                  :name="request.cat.name"
                />
              </div>
              <div class="p-5">
                <div class="flex items-start justify-between gap-3">
                  <h2 class="text-lg font-bold">{{ request.cat.name }}</h2>
                  <span
                    class="shrink-0 rounded-full bg-[#e4ecdf] px-3 py-1 text-sm font-semibold text-[#3f5a3e]"
                  >
                    {{ formatPrice(request.pricePerDay) }}/day
                  </span>
                </div>
                <p
                  v-if="catDetails(request.cat)"
                  class="mt-1 text-sm text-[#5b6b57]"
                >
                  {{ catDetails(request.cat) }}
                </p>
                <p class="mt-3 font-semibold">
                  {{ formatDateRange(request.startDate, request.endDate) }}
                </p>
                <p class="text-sm text-[#5b6b57]">
                  {{
                    plural(countDays(request.startDate, request.endDate), "day")
                  }}
                  · {{ plural(request.visitsPerDay, "visit") }} a day ·
                  {{ request.city }}
                </p>
                <p class="mt-1 text-sm text-[#5b6b57]">
                  Visits: {{ timeWindowsLabel(request.timeWindows).toLowerCase() }}
                </p>
                <p class="mt-3 flex items-center justify-between gap-2 text-sm text-[#5b6b57]">
                  <span>Posted by {{ request.owner.name }}</span>
                  <ApplicationStatusBadge
                    v-if="request.myApplication"
                    :status="request.myApplication.status"
                  />
                </p>
              </div>
            </RouterLink>
          </li>
        </ul>

        <nav
          v-if="result.totalPages > 1"
          class="mt-8 flex items-center justify-center gap-4"
          aria-label="Pages"
        >
          <button
            type="button"
            :class="secondaryButton"
            :disabled="result.page <= 1"
            @click="goToPage(result.page - 1)"
          >
            Previous
          </button>
          <span class="text-sm text-[#5b6b57]"
            >Page {{ result.page }} of {{ result.totalPages }}</span
          >
          <button
            type="button"
            :class="secondaryButton"
            :disabled="result.page >= result.totalPages"
            @click="goToPage(result.page + 1)"
          >
            Next
          </button>
        </nav>
      </template>
    </template>
  </section>
</template>
