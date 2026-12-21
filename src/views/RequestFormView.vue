<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { listMyCats } from "@/api/cats";
import { createSittingRequest } from "@/api/sittingRequests";
import FormField from "@/components/FormField.vue";
import { countDays, isRealDate, todayISO } from "@/lib/dates";
import { formatPrice, plural } from "@/lib/format";
import {
  MAX_DAYS,
  MAX_VISITS,
  validateRequestForm,
  type RequestFormValues,
} from "@/lib/requestForm";
import {
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";
import type { Cat } from "@/types/cat";

const route = useRoute();
const router = useRouter();

const cats = ref<Cat[]>([]);
const isLoadingCats = ref(true);
const isSaving = ref(false);
const errorMessage = ref("");
// Errors only appear after the first submit attempt, so the form does not shout while being filled.
const submitted = ref(false);
const today = todayISO();

const form = reactive<RequestFormValues & { address: string; notes: string }>({
  catId: "",
  startDate: "",
  endDate: "",
  visitsPerDay: "2",
  pricePerDay: "",
  city: "",
  address: "",
  notes: "",
});

const errors = computed(() =>
  submitted.value ? validateRequestForm(form) : {},
);

const days = computed(() =>
  isRealDate(form.startDate) &&
  isRealDate(form.endDate) &&
  form.endDate >= form.startDate
    ? countDays(form.startDate, form.endDate)
    : 0,
);

const total = computed(() => {
  const price = Number(form.pricePerDay);
  return days.value > 0 && price > 0 ? days.value * price : null;
});

onMounted(async () => {
  try {
    cats.value = await listMyCats();
    // Coming from "Find a sitter" on a cat card: that cat is already chosen.
    const wanted = String(route.query.catId ?? "");
    if (cats.value.some((cat) => String(cat.id) === wanted))
      form.catId = wanted;
    else if (cats.value.length === 1) form.catId = String(cats.value[0]!.id);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoadingCats.value = false;
  }
});

async function onSubmit() {
  submitted.value = true;
  if (Object.keys(validateRequestForm(form)).length > 0) return;

  errorMessage.value = "";
  isSaving.value = true;
  try {
    await createSittingRequest({
      catId: Number(form.catId),
      startDate: form.startDate,
      endDate: form.endDate,
      visitsPerDay: Number(form.visitsPerDay),
      pricePerDay: Number(form.pricePerDay),
      city: form.city.trim(),
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
    });
    await router.push({ name: "requests" });
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <section class="mx-auto max-w-3xl">
    <RouterLink
      :to="{ name: 'requests' }"
      class="text-sm font-semibold text-[#4f6b4e] underline"
      >Back to my requests</RouterLink
    >
    <h1 class="mt-3 text-3xl font-bold">Ask for a sitter</h1>

    <p v-if="isLoadingCats" class="mt-8 text-[#5b6b57]">Loading...</p>

    <div
      v-else-if="cats.length === 0"
      :class="[cardClass, 'mt-8 p-8 text-center']"
    >
      <p class="text-xl font-bold">Add a cat first</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        A request is always for one of your cats.
      </p>
      <RouterLink :to="{ name: 'cat-new' }" :class="[primaryButton, 'mt-5']"
        >Add a cat</RouterLink
      >
    </div>

    <form v-else class="mt-6 space-y-8" novalidate @submit.prevent="onSubmit">
      <div :class="[cardClass, 'space-y-5 p-6']">
        <h2 class="text-xl font-bold">When do you need someone?</h2>

        <FormField label="Which cat?" for="catId" :error="errors.catId">
          <select id="catId" v-model="form.catId" :class="inputClass">
            <option value="" disabled>Choose a cat</option>
            <option v-for="cat in cats" :key="cat.id" :value="String(cat.id)">
              {{ cat.name }}
            </option>
          </select>
        </FormField>

        <div class="grid gap-5 sm:grid-cols-2">
          <FormField
            label="First day"
            for="startDate"
            :error="errors.startDate"
          >
            <input
              id="startDate"
              v-model="form.startDate"
              type="date"
              :min="today"
              :class="inputClass"
            />
          </FormField>
          <FormField
            label="Last day"
            for="endDate"
            :error="errors.endDate"
            :hint="`Up to ${MAX_DAYS} days.`"
          >
            <input
              id="endDate"
              v-model="form.endDate"
              type="date"
              :min="form.startDate || today"
              :class="inputClass"
            />
          </FormField>
        </div>

        <div class="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Visits per day"
            for="visitsPerDay"
            :error="errors.visitsPerDay"
          >
            <select
              id="visitsPerDay"
              v-model="form.visitsPerDay"
              :class="inputClass"
            >
              <option v-for="n in MAX_VISITS" :key="n" :value="String(n)">
                {{ plural(n, "visit") }}
              </option>
            </select>
          </FormField>
          <FormField
            label="Your offer per day (₾)"
            for="pricePerDay"
            :error="errors.pricePerDay"
          >
            <input
              id="pricePerDay"
              v-model="form.pricePerDay"
              type="number"
              min="1"
              max="10000"
              step="0.5"
              inputmode="decimal"
              placeholder="25"
              :class="inputClass"
            />
          </FormField>
        </div>

        <p
          v-if="total !== null"
          class="rounded-xl bg-[#e4ecdf] px-4 py-3 text-sm text-[#3f5a3e]"
        >
          {{ plural(days, "day") }} ×
          {{ formatPrice(Number(form.pricePerDay)) }} =
          <strong>{{ formatPrice(total) }}</strong>
          in total ({{ plural(Number(form.visitsPerDay), "visit") }} a day).
        </p>
      </div>

      <div :class="[cardClass, 'space-y-5 p-6']">
        <h2 class="text-xl font-bold">Where?</h2>
        <FormField
          label="City"
          for="city"
          :error="errors.city"
          hint="Sitters see this when they browse."
        >
          <input
            id="city"
            v-model="form.city"
            type="text"
            maxlength="100"
            placeholder="Tbilisi"
            :class="inputClass"
          />
        </FormField>
        <FormField
          label="Address"
          for="address"
          hint="Private. Only the sitter you accept will see it."
        >
          <input
            id="address"
            v-model="form.address"
            type="text"
            maxlength="255"
            :class="inputClass"
          />
        </FormField>
        <FormField
          label="Notes for the sitter"
          for="notes"
          hint="Private too, so feel free to add access details. Shared only with the sitter you accept."
        >
          <textarea
            id="notes"
            v-model="form.notes"
            rows="3"
            maxlength="1000"
            placeholder="Door code, preferred times, anything useful"
            :class="inputClass"
          />
        </FormField>
      </div>

      <p
        v-if="errorMessage"
        class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <div class="flex gap-3">
        <button type="submit" :class="primaryButton" :disabled="isSaving">
          {{ isSaving ? "Posting..." : "Post request" }}
        </button>
        <RouterLink :to="{ name: 'requests' }" :class="secondaryButton"
          >Cancel</RouterLink
        >
      </div>
    </form>
  </section>
</template>
