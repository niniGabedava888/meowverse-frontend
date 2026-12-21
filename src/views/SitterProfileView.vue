<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import {
  createSitterProfile,
  getMySitterProfile,
  updateSitterProfile,
} from "@/api/sitterProfile";
import FormField from "@/components/FormField.vue";
import {
  buildSitterProfilePayload,
  validateSitterProfile,
  type SitterProfileFormValues,
} from "@/lib/sitterProfileForm";
import { cardClass, inputClass, primaryButton } from "@/lib/ui";

const form = reactive<SitterProfileFormValues>({
  bio: "",
  city: "",
  experienceInYears: "",
  hourlyRate: "",
});

// null while loading, false when the user has no profile yet, true once one exists.
const hasProfile = ref<boolean | null>(null);
const isSaving = ref(false);
const submitted = ref(false);
const errorMessage = ref("");
const savedMessage = ref("");

const isEdit = computed(() => hasProfile.value === true);
const errors = computed(() =>
  submitted.value ? validateSitterProfile(form) : {},
);

onMounted(async () => {
  try {
    const profile = await getMySitterProfile();
    hasProfile.value = profile !== null;
    if (profile) {
      form.bio = profile.bio;
      form.city = profile.city;
      form.experienceInYears = profile.experienceInYears;
      form.hourlyRate = profile.hourlyRate ?? "";
    }
  } catch (error) {
    hasProfile.value = false;
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  }
});

async function onSubmit() {
  submitted.value = true;
  savedMessage.value = "";
  if (Object.keys(validateSitterProfile(form)).length > 0) return;

  errorMessage.value = "";
  isSaving.value = true;
  try {
    const payload = buildSitterProfilePayload(form, isEdit.value);
    if (isEdit.value) await updateSitterProfile(payload);
    else await createSitterProfile(payload);
    hasProfile.value = true;
    submitted.value = false;
    savedMessage.value = "Your sitter profile is saved.";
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
    <h1 class="text-3xl font-bold">Sitter profile</h1>
    <p class="mt-2 text-[#5b6b57]">
      Owners read this before they accept you, so tell them who will be visiting
      their cat.
    </p>

    <p v-if="hasProfile === null" class="mt-8 text-[#5b6b57]">Loading...</p>

    <form v-else class="mt-6 space-y-8" novalidate @submit.prevent="onSubmit">
      <div :class="[cardClass, 'space-y-5 p-6']">
        <FormField
          label="About you"
          for="bio"
          :error="errors.bio"
          hint="Your experience with cats, how you spend your visits, why owners can trust you."
        >
          <textarea
            id="bio"
            v-model="form.bio"
            rows="5"
            maxlength="1000"
            :class="inputClass"
          />
        </FormField>

        <div class="grid gap-5 sm:grid-cols-2">
          <FormField label="City" for="city" :error="errors.city">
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
            label="Years of experience"
            for="experienceInYears"
            :error="errors.experienceInYears"
          >
            <input
              id="experienceInYears"
              v-model="form.experienceInYears"
              type="number"
              min="0"
              max="80"
              step="1"
              inputmode="numeric"
              :class="inputClass"
            />
          </FormField>
        </div>

        <FormField
          label="Usual rate per hour (₾), optional"
          for="hourlyRate"
          :error="errors.hourlyRate"
          hint="Only a guide for owners. Each request has its own offer."
        >
          <input
            id="hourlyRate"
            v-model="form.hourlyRate"
            type="number"
            min="0"
            step="0.5"
            inputmode="decimal"
            :class="inputClass"
          />
        </FormField>
      </div>

      <p
        v-if="savedMessage"
        class="rounded-xl bg-[#e4ecdf] px-4 py-3 text-sm text-[#3f5a3e]"
        role="status"
      >
        {{ savedMessage }}
      </p>
      <p
        v-if="errorMessage"
        class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <button type="submit" :class="primaryButton" :disabled="isSaving">
        {{
          isSaving ? "Saving..." : isEdit ? "Save changes" : "Create my profile"
        }}
      </button>
    </form>
  </section>
</template>
