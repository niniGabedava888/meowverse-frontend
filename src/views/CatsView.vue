<script setup lang="ts">
import { onMounted, ref } from "vue";
import { deleteCat, listMyCats } from "@/api/cats";
import CatAvatar from "@/components/CatAvatar.vue";
import { ageLabel } from "@/lib/format";
import {
  cardClass,
  dangerButton,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";
import type { Cat } from "@/types/cat";

const cats = ref<Cat[]>([]);
const isLoading = ref(true);
const errorMessage = ref("");
// Deleting asks twice: the first click only arms the button for this cat.
const confirmingId = ref<number | null>(null);
const deletingId = ref<number | null>(null);

onMounted(async () => {
  try {
    cats.value = await listMyCats();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
});

async function remove(cat: Cat) {
  errorMessage.value = "";
  deletingId.value = cat.id;
  try {
    await deleteCat(cat.id);
    cats.value = cats.value.filter((c) => c.id !== cat.id);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Something went wrong";
  } finally {
    deletingId.value = null;
    confirmingId.value = null;
  }
}

function details(cat: Cat) {
  return [
    cat.breed,
    ageLabel(cat.birthDate),
    cat.sex === "MALE" ? "Male" : cat.sex === "FEMALE" ? "Female" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-bold">My cats</h1>
      <RouterLink :to="{ name: 'cat-new' }" :class="primaryButton"
        >Add a cat</RouterLink
      >
    </div>

    <p
      v-if="errorMessage"
      class="mt-5 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading your cats...</p>

    <div
      v-else-if="cats.length === 0"
      :class="[cardClass, 'mt-8 p-8 text-center']"
    >
      <p class="text-xl font-bold">No cats yet</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        Add your cat with their feeding and care notes. A sitter will see
        exactly what they need to know.
      </p>
      <RouterLink :to="{ name: 'cat-new' }" :class="[primaryButton, 'mt-5']"
        >Add your first cat</RouterLink
      >
    </div>

    <ul v-else class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="cat in cats"
        :key="cat.id"
        :class="[cardClass, 'overflow-hidden']"
      >
        <div class="aspect-[4/3] w-full bg-[#e4ecdf]">
          <CatAvatar :photo-url="cat.photoUrl" :name="cat.name" />
        </div>
        <div class="p-5">
          <h2 class="text-xl font-bold">{{ cat.name }}</h2>
          <p v-if="details(cat)" class="mt-1 text-sm text-[#5b6b57]">
            {{ details(cat) }}
          </p>

          <div class="mt-4 flex flex-wrap gap-2">
            <RouterLink
              :to="{ name: 'request-new', query: { catId: cat.id } }"
              :class="secondaryButton"
            >
              Find a sitter
            </RouterLink>
            <RouterLink
              :to="{ name: 'cat-edit', params: { id: cat.id } }"
              :class="secondaryButton"
            >
              Edit
            </RouterLink>

            <button
              v-if="confirmingId !== cat.id"
              type="button"
              :class="dangerButton"
              @click="confirmingId = cat.id"
            >
              Delete
            </button>
            <template v-else>
              <button
                type="button"
                :class="dangerButton"
                :disabled="deletingId === cat.id"
                @click="remove(cat)"
              >
                {{ deletingId === cat.id ? "Deleting..." : "Yes, delete" }}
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
