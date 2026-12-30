<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { getMe, updateMe } from "@/api/users";
import FormField from "@/components/FormField.vue";
import { cardClass, inputClass, primaryButton, secondaryButton } from "@/lib/ui";
import { useAuthStore } from "@/stores/auth-store";
import type { CurrentUser } from "@/types/user";

const auth = useAuthStore();

// What is saved on the server; the form is what is being typed.
const account = ref<CurrentUser | null>(null);
const form = reactive({ name: "", surname: "", phone: "" });
const isLoading = ref(true);
const isSaving = ref(false);
const submitted = ref(false);
const errorMessage = ref("");
const saved = ref(false);

const errors = computed(() => ({
  name: submitted.value && !form.name.trim() ? "Enter your first name." : undefined,
  surname: submitted.value && !form.surname.trim() ? "Enter your last name." : undefined,
}));

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

function show(user: CurrentUser) {
  account.value = user;
  Object.assign(form, { name: user.name, surname: user.surname, phone: user.phone ?? "" });
}

onMounted(async () => {
  try {
    show(await getMe());
  } catch (error) {
    // No form in this case: saving empty boxes would erase what is there.
    errorMessage.value = errorText(error);
  } finally {
    isLoading.value = false;
  }
});

async function onSubmit() {
  submitted.value = true;
  saved.value = false;
  errorMessage.value = "";
  if (!form.name.trim() || !form.surname.trim()) return;

  isSaving.value = true;
  try {
    const user = await updateMe({
      name: form.name.trim(),
      surname: form.surname.trim(),
      phone: form.phone.trim() || null,
    });
    show(user);
    auth.setUser(user);
    saved.value = true;
  } catch (error) {
    errorMessage.value = errorText(error);
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <section class="mx-auto max-w-2xl space-y-5">
    <h1 class="text-3xl font-bold">My account</h1>

    <p v-if="isLoading" class="text-[#5b6b57]">Loading...</p>

    <p
      v-else-if="!account"
      class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <template v-else>
      <header :class="[cardClass, 'flex items-center gap-4 p-6']">
        <span
          class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#6b8a69] text-2xl font-bold text-white"
          aria-hidden="true"
          >{{ account.name.charAt(0).replace(/[a-z]/, (c) => c.toUpperCase()) }}</span
        >
        <div class="min-w-0">
          <p class="text-xl font-bold">{{ account.name }} {{ account.surname }}</p>
          <p class="truncate text-[#5b6b57]">{{ account.email }}</p>
        </div>
      </header>

      <form
        :class="[cardClass, 'space-y-5 p-6']"
        novalidate
        @submit.prevent="onSubmit"
        @input="saved = false"
      >
        <h2 class="text-xl font-bold">Your details</h2>
        <div class="grid gap-5 sm:grid-cols-2">
          <FormField label="First name" for="name" :error="errors.name">
            <input id="name" v-model="form.name" autocomplete="given-name" maxlength="32" :class="inputClass" />
          </FormField>
          <FormField label="Last name" for="surname" :error="errors.surname">
            <input id="surname" v-model="form.surname" autocomplete="family-name" maxlength="32" :class="inputClass" />
          </FormField>
        </div>
        <FormField
          label="Phone number"
          for="phone"
          hint="Private. Shown only to your sitter or owner after you both agree."
        >
          <input
            id="phone"
            v-model="form.phone"
            type="tel"
            autocomplete="tel"
            maxlength="32"
            placeholder="+995 555 12 34 56"
            :class="inputClass"
          />
        </FormField>

        <p v-if="errorMessage" class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]" role="alert">
          {{ errorMessage }}
        </p>
        <div class="flex items-center gap-4">
          <button type="submit" :class="primaryButton" :disabled="isSaving">
            {{ isSaving ? "Saving..." : "Save changes" }}
          </button>
          <p v-if="saved" class="text-sm font-semibold text-[#3f5a3e]" role="status">Saved.</p>
        </div>
      </form>

      <div :class="[cardClass, 'flex flex-wrap items-center justify-between gap-3 p-6']">
        <div>
          <h2 class="font-bold">Sitter profile</h2>
          <p class="text-sm text-[#5b6b57]">What owners see when you apply to look after their cat.</p>
        </div>
        <RouterLink :to="{ name: 'sitter-profile' }" :class="secondaryButton">Open sitter profile</RouterLink>
      </div>
    </template>
  </section>
</template>
