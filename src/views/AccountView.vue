<script setup lang="ts">
import { onMounted, ref } from "vue";
import { getMe, updateMyPhone } from "@/api/users";
import FormField from "@/components/FormField.vue";
import { cardClass, inputClass, primaryButton } from "@/lib/ui";

const phone = ref("");
const isLoading = ref(true);
const isSaving = ref(false);
const loadFailed = ref(false);
const errorMessage = ref("");
const saved = ref(false);

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

onMounted(async () => {
  try {
    phone.value = (await getMe()).phone ?? "";
  } catch (error) {
    // Without the current number, saving an empty box would erase it.
    loadFailed.value = true;
    errorMessage.value = errorText(error);
  } finally {
    isLoading.value = false;
  }
});

async function onSubmit() {
  errorMessage.value = "";
  saved.value = false;
  isSaving.value = true;
  try {
    phone.value = (await updateMyPhone(phone.value.trim() || null)).phone ?? "";
    saved.value = true;
  } catch (error) {
    errorMessage.value = errorText(error);
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <section class="mx-auto max-w-xl">
    <h1 class="text-3xl font-bold">My account</h1>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading...</p>

    <p
      v-else-if="loadFailed"
      class="mt-8 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <form
      v-else
      :class="[cardClass, 'mt-6 space-y-5 p-6']"
      novalidate
      @submit.prevent="onSubmit"
    >
      <FormField
        label="Phone number"
        for="phone"
        hint="Private. Shown only to your sitter or owner after you both agree."
      >
        <input
          id="phone"
          v-model="phone"
          type="tel"
          autocomplete="tel"
          maxlength="32"
          placeholder="+995 555 12 34 56"
          :class="inputClass"
          @input="saved = false"
        />
      </FormField>
      <p
        v-if="errorMessage"
        class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <p
        v-if="saved"
        class="text-sm font-semibold text-[#3f5a3e]"
        role="status"
      >
        Saved.
      </p>
      <button type="submit" :class="primaryButton" :disabled="isSaving">
        {{ isSaving ? "Saving..." : "Save" }}
      </button>
    </form>
  </section>
</template>
