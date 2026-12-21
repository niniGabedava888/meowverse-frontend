<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import { createCat, getCat, updateCat } from "@/api/cats";
import { uploadImage, validateImage } from "@/api/uploads";
import CatAvatar from "@/components/CatAvatar.vue";
import FormField from "@/components/FormField.vue";
import { buildCatPayload, type CatFormValues } from "@/lib/catForm";
import { todayISO } from "@/lib/dates";
import {
  cardClass,
  dangerButton,
  inputClass,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";

const route = useRoute();
const router = useRouter();

const catId = computed(() =>
  route.params.id ? Number(route.params.id) : null,
);
const isEdit = computed(() => catId.value !== null);

const form = reactive<CatFormValues>({
  name: "",
  breed: "",
  birthDate: "",
  sex: "",
  description: "",
  feedingInstructions: "",
  medication: "",
  vetName: "",
  vetPhone: "",
  temperament: "",
});

const savedPhotoUrl = ref<string | null>(null);
const photoFile = ref<File | null>(null);
const removePhoto = ref(false);
const previewUrl = ref<string | null>(null);
const photoInput = ref<HTMLInputElement | null>(null);

const isLoading = ref(false);
const isSaving = ref(false);
const errorMessage = ref("");
const photoError = ref("");
const maxBirthDate = todayISO();

// Show the new file if one was picked, the saved photo otherwise, nothing if it is being removed.
const shownPhoto = computed(() =>
  removePhoto.value ? null : (previewUrl.value ?? savedPhotoUrl.value),
);

watch(photoFile, (file) => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = file ? URL.createObjectURL(file) : null;
});
onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});

onMounted(async () => {
  if (catId.value === null) return;
  isLoading.value = true;
  try {
    const cat = await getCat(catId.value);
    form.name = cat.name;
    form.breed = cat.breed ?? "";
    form.birthDate = cat.birthDate ? cat.birthDate.slice(0, 10) : "";
    form.sex = cat.sex ?? "";
    form.description = cat.description ?? "";
    form.feedingInstructions = cat.feedingInstructions ?? "";
    form.medication = cat.medication ?? "";
    form.vetName = cat.vetName ?? "";
    form.vetPhone = cat.vetPhone ?? "";
    form.temperament = cat.temperament ?? "";
    savedPhotoUrl.value = cat.photoUrl;
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
});

function onPhotoPicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  photoError.value = file ? (validateImage(file) ?? "") : "";
  photoFile.value = photoError.value ? null : file;
  if (photoFile.value) removePhoto.value = false;
  // Forget the picker's own selection (we keep the File in photoFile), so choosing the very same
  // file again later still fires a change event.
  input.value = "";
}

/** "Remove photo": whatever is shown now goes away, the saved photo included, when the form is saved. */
function clearPhoto() {
  photoFile.value = null;
  photoError.value = "";
  removePhoto.value = savedPhotoUrl.value !== null;
}

async function onSubmit() {
  errorMessage.value = "";
  isSaving.value = true;
  try {
    const payload = buildCatPayload(form, isEdit.value);

    // The photo goes first: if the upload fails nothing is saved, and the user can just retry.
    if (photoFile.value) {
      payload.photoKey = await uploadImage(photoFile.value, "CAT_PHOTO");
    } else if (removePhoto.value) {
      payload.photoKey = null;
    }

    if (catId.value === null) await createCat(payload);
    else await updateCat(catId.value, payload);

    await router.push({ name: "cats" });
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
      :to="{ name: 'cats' }"
      class="text-sm font-semibold text-[#4f6b4e] underline"
      >Back to my cats</RouterLink
    >
    <h1 class="mt-3 text-3xl font-bold">
      {{ isEdit ? "Edit cat" : "Add a cat" }}
    </h1>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading...</p>

    <form v-else class="mt-6 space-y-8" @submit.prevent="onSubmit">
      <div :class="[cardClass, 'space-y-5 p-6']">
        <h2 class="text-xl font-bold">About your cat</h2>

        <div class="flex items-center gap-4">
          <div class="h-24 w-24 shrink-0 overflow-hidden rounded-2xl">
            <CatAvatar
              :photo-url="shownPhoto"
              :name="form.name || 'Your cat'"
            />
          </div>
          <div class="space-y-2">
            <p class="text-sm font-semibold">Photo</p>
            <input
              id="photo"
              ref="photoInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="sr-only"
              @change="onPhotoPicked"
            />
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                :class="secondaryButton"
                @click="photoInput?.click()"
              >
                {{ shownPhoto ? "Choose a different photo" : "Choose a photo" }}
              </button>
              <button
                v-if="shownPhoto"
                type="button"
                :class="dangerButton"
                @click="clearPhoto"
              >
                Remove photo
              </button>
              <button
                v-if="removePhoto && savedPhotoUrl && !photoFile"
                type="button"
                :class="secondaryButton"
                @click="removePhoto = false"
              >
                Keep the current photo
              </button>
            </div>
            <p v-if="photoFile" class="text-sm text-[#5b6b57]">
              {{ photoFile.name }} will be saved when you save the cat.
            </p>
            <p v-else-if="removePhoto" class="text-sm text-[#5b6b57]">
              The photo will be removed when you save.
            </p>
            <p v-if="photoError" class="text-sm text-[#9a3b12]" role="alert">
              {{ photoError }}
            </p>
          </div>
        </div>

        <FormField label="Name" for="name">
          <input
            id="name"
            v-model="form.name"
            type="text"
            required
            maxlength="50"
            placeholder="Miso"
            :class="inputClass"
          />
        </FormField>

        <div class="grid gap-5 sm:grid-cols-3">
          <FormField label="Breed" for="breed">
            <input
              id="breed"
              v-model="form.breed"
              type="text"
              maxlength="50"
              placeholder="Domestic shorthair"
              :class="inputClass"
            />
          </FormField>
          <FormField label="Birth date" for="birthDate">
            <input
              id="birthDate"
              v-model="form.birthDate"
              type="date"
              :max="maxBirthDate"
              :class="inputClass"
            />
          </FormField>
          <FormField label="Sex" for="sex">
            <select id="sex" v-model="form.sex" :class="inputClass">
              <option value="">Not sure</option>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
            </select>
          </FormField>
        </div>

        <FormField
          label="Temperament"
          for="temperament"
          hint="Shy, playful, scared of strangers..."
        >
          <input
            id="temperament"
            v-model="form.temperament"
            type="text"
            maxlength="500"
            :class="inputClass"
          />
        </FormField>
        <FormField label="Description" for="description">
          <textarea
            id="description"
            v-model="form.description"
            rows="3"
            maxlength="500"
            :class="inputClass"
          />
        </FormField>
      </div>

      <div :class="[cardClass, 'space-y-5 p-6']">
        <h2 class="text-xl font-bold">Care notes for the sitter</h2>
        <FormField
          label="Feeding"
          for="feedingInstructions"
          hint="What, how much and when."
        >
          <textarea
            id="feedingInstructions"
            v-model="form.feedingInstructions"
            rows="3"
            maxlength="1000"
            :class="inputClass"
          />
        </FormField>
        <FormField label="Medication" for="medication">
          <textarea
            id="medication"
            v-model="form.medication"
            rows="2"
            maxlength="1000"
            :class="inputClass"
          />
        </FormField>
        <div class="grid gap-5 sm:grid-cols-2">
          <FormField label="Vet name" for="vetName">
            <input
              id="vetName"
              v-model="form.vetName"
              type="text"
              maxlength="100"
              :class="inputClass"
            />
          </FormField>
          <FormField label="Vet phone" for="vetPhone">
            <input
              id="vetPhone"
              v-model="form.vetPhone"
              type="tel"
              maxlength="20"
              placeholder="+995 555 12 34 56"
              :class="inputClass"
            />
          </FormField>
        </div>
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
          {{ isSaving ? "Saving..." : isEdit ? "Save changes" : "Add cat" }}
        </button>
        <RouterLink :to="{ name: 'cats' }" :class="secondaryButton"
          >Cancel</RouterLink
        >
      </div>
    </form>
  </section>
</template>
