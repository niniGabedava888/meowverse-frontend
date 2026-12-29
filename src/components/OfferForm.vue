<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import FormField from "@/components/FormField.vue";
import { MAX_VISITS } from "@/lib/fieldRules";
import { formatPrice, plural } from "@/lib/format";
import { comparedToAsking } from "@/lib/negotiation";
import { MAX_MESSAGE, toOfferInput, validateOfferForm } from "@/lib/offerForm";
import { inputClass, primaryButton, secondaryButton } from "@/lib/ui";
import type { OfferInput } from "@/types/application";

/**
 * Price, visits and a message: used both for a sitter's first offer and for every counter-offer,
 * because both are "here are the full terms I propose".
 */
const props = defineProps<{
  initialPrice: number;
  initialVisits: number;
  /** How many days the request covers, to show the total. */
  days: number;
  /** What the owner originally asked per day, to compare against. */
  askingPrice: number;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  messageLabel: string;
  messagePlaceholder?: string;
  errorMessage?: string;
  /** Shows a Cancel button (for the counter-offer form that opens inline). */
  cancellable?: boolean;
}>();

const emit = defineEmits<{ submit: [input: OfferInput]; cancel: [] }>();

const form = reactive({
  pricePerDay: props.initialPrice as string | number,
  visitsPerDay: String(props.initialVisits),
  message: "",
});
// Errors only appear after the first submit attempt, so the form does not shout while being filled.
const submitted = ref(false);

const errors = computed(() => (submitted.value ? validateOfferForm(form) : {}));

const price = computed(() => Number(form.pricePerDay));
const total = computed(() =>
  props.days > 0 && price.value > 0 ? props.days * price.value : null,
);
const comparison = computed(() =>
  price.value > 0 && !errors.value.pricePerDay
    ? comparedToAsking(price.value, props.askingPrice)
    : null,
);

function onSubmit() {
  submitted.value = true;
  if (Object.keys(validateOfferForm(form)).length > 0) return;
  emit("submit", toOfferInput(form));
}
</script>

<template>
  <form class="space-y-5" novalidate @submit.prevent="onSubmit">
    <div class="grid gap-5 sm:grid-cols-2">
      <FormField
        label="Price per day (₾)"
        for="offer-price"
        :error="errors.pricePerDay"
      >
        <input
          id="offer-price"
          v-model="form.pricePerDay"
          type="number"
          min="1"
          max="10000"
          step="0.5"
          inputmode="decimal"
          :class="inputClass"
        />
      </FormField>
      <FormField
        label="Visits per day"
        for="offer-visits"
        :error="errors.visitsPerDay"
      >
        <select id="offer-visits" v-model="form.visitsPerDay" :class="inputClass">
          <option v-for="n in MAX_VISITS" :key="n" :value="String(n)">
            {{ plural(n, "visit") }}
          </option>
        </select>
      </FormField>
    </div>

    <p
      v-if="total !== null"
      class="rounded-xl bg-[#e4ecdf] px-4 py-3 text-sm text-[#3f5a3e]"
    >
      {{ plural(days, "day") }} × {{ formatPrice(price) }} =
      <strong>{{ formatPrice(total) }}</strong> in total.
      <span v-if="comparison" class="block text-[#5b6b57]">{{ comparison }}</span>
    </p>

    <FormField :label="messageLabel" for="offer-message" :error="errors.message">
      <textarea
        id="offer-message"
        v-model="form.message"
        rows="3"
        :maxlength="MAX_MESSAGE"
        :placeholder="messagePlaceholder"
        :class="inputClass"
      />
    </FormField>

    <p
      v-if="errorMessage"
      class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <div class="flex flex-wrap gap-3">
      <button type="submit" :class="primaryButton" :disabled="busy">
        {{ busy ? busyLabel : submitLabel }}
      </button>
      <button
        v-if="cancellable"
        type="button"
        :class="secondaryButton"
        :disabled="busy"
        @click="emit('cancel')"
      >
        Cancel
      </button>
    </div>
  </form>
</template>
